import React, { useState } from 'react';
import { normalizeMerchantName, predictCategory } from '../utils/transactionUtils';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, TextInput, Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import axios from 'axios';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { doc, collection, writeBatch, setDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';

export default function Upload() {
    const [file, setFile] = useState(null);
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState('');

    const { user } = useAuth();
    const router = useRouter();

    const pickDocument = async () => {
        try {
            const result = await DocumentPicker.getDocumentAsync({
                type: 'application/pdf',
                copyToCacheDirectory: true,
            });

            if (result.canceled === false) {
                // Expo Document Picker returns 'assets' array in recent versions or just result object
                const asset = result.assets ? result.assets[0] : result;
                setFile(asset);
                setStatus(`Selected: ${asset.name}`);
            }
        } catch (err) {
            console.log('Document selection error:', err);
            setStatus('Error selecting document');
        }
    };

    const processFile = async () => {
        if (!file) {
            setStatus('Please select a PDF file first.');
            return;
        }

        setLoading(true);
        setStatus('Uploading and Parsing...');

        try {
            const formData = new FormData();

            if (Platform.OS === 'web') {
                if (file.file) {
                    formData.append('file', file.file);
                } else {
                    const res = await fetch(file.uri);
                    const blob = await res.blob();
                    formData.append('file', blob, file.name || 'statement.pdf');
                }
            } else {
                // React Native form data requires specific format for files
                const fileToUpload = {
                    uri: file.uri,
                    name: file.name || 'statement.pdf',
                    type: file.mimeType || 'application/pdf',
                };
                formData.append('file', fileToUpload);
            }

            if (password) {
                formData.append('password', password);
            }

            // 10.0.2.2 for Android Emulator localhost, localhost for iOS/Web
            // Since we are likely on web or using tunnel, simple localhost might fail on device.
            // But for this environment (Windows), localhost is fine for Web.
            // NOTE: backend port 8000
            const response = await axios.post('http://127.0.0.1:8000/parse', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            if (response.data.error) {
                throw new Error(response.data.error);
            }

            const transactions = response.data.transactions;
            setStatus(`Parsed ${transactions.length} transactions. Overwriting Database...`);

            const userTxRef = collection(db, 'users', user.uid, 'transactions');

            // 1. Delete Existing Data (Batching)
            const snapshot = await getDocs(userTxRef);
            const BATCH_SIZE = 450;
            let currentBatch = writeBatch(db);
            let count = 0;
            let batchPromises = [];

            snapshot.docs.forEach((doc) => {
                currentBatch.delete(doc.ref);
                count++;
                if (count >= BATCH_SIZE) {
                    batchPromises.push(currentBatch.commit());
                    currentBatch = writeBatch(db);
                    count = 0;
                }
            });
            if (count > 0) batchPromises.push(currentBatch.commit());
            await Promise.all(batchPromises);

            // 2. Add New Data (Batching)
            // Fetch Rules First
            const rulesSnap = await getDocs(collection(db, 'users', user.uid, 'merchant_rules'));
            const rules = {};
            rulesSnap.forEach(d => {
                rules[d.id] = d.data().category;
            });

            currentBatch = writeBatch(db);
            count = 0;
            batchPromises = [];

            transactions.forEach((tx) => {
                const docRef = doc(userTxRef);
                const merchantName = normalizeMerchantName(tx.narration);
                const category = rules[merchantName] || predictCategory(merchantName);

                currentBatch.set(docRef, {
                    ...tx,
                    timestamp: new Date(),
                    category
                });
                count++;
                if (count >= BATCH_SIZE) {
                    batchPromises.push(currentBatch.commit());
                    currentBatch = writeBatch(db);
                    count = 0;
                }
            });
            if (count > 0) batchPromises.push(currentBatch.commit());
            await Promise.all(batchPromises);

            // 3. Auto-update Account Balance from Latest Transaction
            // Sort by date (DD/MM/YY or DD/MM/YYYY)
            const parseDate = (dateStr) => {
                if (!dateStr) return new Date(0);
                const parts = dateStr.split('/');
                if (parts.length !== 3) return new Date(0);

                const [d, m, y] = parts;
                const year = y.length === 2 ? `20${y}` : y;
                return new Date(`${year}-${m}-${d}`);
            };

            const sortedTx = [...transactions].sort((a, b) => parseDate(b.date) - parseDate(a.date));
            const latestTx = sortedTx[0];

            if (latestTx && latestTx.balance !== null && latestTx.balance !== undefined) {
                const userRef = doc(db, 'users', user.uid);
                await setDoc(userRef, { accountBalance: latestTx.balance.toString() }, { merge: true });
                setStatus(`Parsed ${transactions.length} txs. Updated Balance: ₹${latestTx.balance}`);
            } else {
                setStatus(`Parsed ${transactions.length} transactions. Overwriting Database...`);
            }

            setStatus('Success! Redirecting...');
            setTimeout(() => {
                router.replace('/dashboard');
            }, 1000);

        } catch (err) {
            console.error(err);
            setStatus(`Error: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={STYLES.container}>
            <Text style={[STYLES.heading, { textAlign: 'center' }]}>UPLOAD STATEMENT</Text>

            <View style={STYLES.card}>
                <Text style={{ marginBottom: 10, color: COLORS.textLight }}>
                    Please upload your bank statement PDF. If it is password protected, enter the password below.
                </Text>

                <TouchableOpacity onPress={pickDocument} style={[STYLES.button, { backgroundColor: COLORS.secondary }]}>
                    <Text style={STYLES.buttonText}>
                        {file ? 'CHANGE FILE' : 'SELECT PDF'}
                    </Text>
                </TouchableOpacity>

                {file && (
                    <Text style={{ textAlign: 'center', marginBottom: 10, fontWeight: 'bold' }}>
                        {file.name}
                    </Text>
                )}

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>PASSWORD (Optional)</Text>
                    <TextInput
                        style={STYLES.input}
                        placeholder="PDF Password"
                        placeholderTextColor={COLORS.textLight}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />
                </View>

                {loading ? (
                    <ActivityIndicator size="large" color={COLORS.primary} style={{ marginVertical: 20 }} />
                ) : (
                    <TouchableOpacity
                        onPress={processFile}
                        style={[STYLES.button, { opacity: file ? 1 : 0.5 }]}
                        disabled={!file}
                    >
                        <Text style={STYLES.buttonText}>PROCESS STATEMENT</Text>
                    </TouchableOpacity>
                )}

                {status ? (
                    <Text style={{ textAlign: 'center', marginTop: 10, color: COLORS.accent }}>
                        {status}
                    </Text>
                ) : null}
            </View>

            <TouchableOpacity onPress={() => router.push('/dashboard')} style={{ marginTop: 20 }}>
                <Text style={{ textAlign: 'center', textDecorationLine: 'underline' }}>
                    Skip to Dashboard
                </Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    inputGroup: {
        marginTop: 15,
    },
    label: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 5,
        letterSpacing: 1,
    },
});

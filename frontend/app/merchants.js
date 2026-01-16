import React, { useEffect, useState } from 'react';
import { normalizeMerchantName, predictCategory } from '../utils/transactionUtils';
import { View, Text, FlatList, TouchableOpacity, Modal, TextInput, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { collection, query, getDocs, doc, writeBatch, setDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';
import { PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

export default function Merchants() {
    const { user } = useAuth();
    const router = useRouter();
    const [merchants, setMerchants] = useState([]);
    const [selectedMerchant, setSelectedMerchant] = useState(null);

    useEffect(() => {
        if (user) calculateMerchants();
    }, [user]);

    const calculateMerchants = async () => {
        const q = query(collection(db, 'users', user.uid, 'transactions'));

        // Fetch Rules
        const rulesSnap = await getDocs(collection(db, 'users', user.uid, 'merchant_rules'));
        const rules = {};
        rulesSnap.forEach(d => {
            rules[d.id] = d.data().category;
        });

        const snapshot = await getDocs(q);
        const groups = {};

        snapshot.forEach(doc => {
            const data = doc.data();
            const displayName = normalizeMerchantName(data.narration);

            if (!groups[displayName]) {
                groups[displayName] = {
                    name: displayName,
                    category: rules[displayName] || 'Uncategorized',
                    count: 0,
                    total: 0,
                    transactions: []
                };
            }
            groups[displayName].count++;
            groups[displayName].transactions.push(data);
            if (data.withdrawal) groups[displayName].total += parseFloat(data.withdrawal);
        });

        // Filter > 3, Sort by COUNT (Interaction Frequency) DESC
        const frequent = Object.values(groups)
            .filter(g => g.count > 3)
            .sort((a, b) => b.count - a.count);

        setMerchants(frequent);
    };

    const saveCategory = async (merchantName, category) => {
        if (!merchantName || !category) return;

        try {
            // 1. Save Rule
            await setDoc(doc(db, 'users', user.uid, 'merchant_rules', merchantName), {
                category,
                updatedAt: new Date()
            }, { merge: true });

            // 2. Batch Update Existing Transactions
            const q = query(collection(db, 'users', user.uid, 'transactions'));
            const snapshot = await getDocs(q);
            const batch = writeBatch(db);
            let count = 0;

            snapshot.forEach(d => {
                const data = d.data();
                if (normalizeMerchantName(data.narration) === merchantName) {
                    batch.update(d.ref, { category });
                    count++;
                }
            });

            if (count > 0) await batch.commit();

            Alert.alert("Success", `Updated category for ${merchantName}`);
            calculateMerchants();
            setSelectedMerchant(prev => ({ ...prev, category }));

        } catch (e) {
            console.error(e);
            Alert.alert("Error", "Failed to update category");
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity onPress={() => setSelectedMerchant(item)} style={STYLES.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: 'bold', fontSize: 16 }}>{item.name}</Text>
                    <Text style={{ fontSize: 12 }}>{item.count} Transactions</Text>
                </View>
                <Text style={{ fontWeight: 'bold' }}>₹{item.total.toFixed(2)}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={STYLES.container}>
            <Text style={STYLES.heading}>MERCHANTS & CUSTOMERS</Text>
            <Text style={{ marginBottom: 10, color: COLORS.textLight }}>Entities with more than 3 transactions</Text>

            <FlatList
                data={merchants}
                renderItem={renderItem}
                keyExtractor={item => item.name}
            />

            <Modal visible={!!selectedMerchant} animationType="slide" transparent>
                <View style={{ flex: 1, backgroundColor: COLORS.background, padding: 20 }}>
                    {selectedMerchant && (
                        <>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={STYLES.heading}>{selectedMerchant.name}</Text>
                                <Text style={{ color: COLORS.secondary, fontWeight: 'bold' }}>{selectedMerchant.category}</Text>
                            </View>

                            <View style={{ marginBottom: 20 }}>
                                <Text style={{ fontSize: 12, marginBottom: 5 }}>SET CATEGORY (Applies to all past & future)</Text>
                                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                                    {['Food', 'Transport', 'Utilities', 'Shopping', 'Entertainment', 'Health', 'Invest', 'Transfer', 'Bill'].map(cat => (
                                        <TouchableOpacity
                                            key={cat}
                                            onPress={() => saveCategory(selectedMerchant.name, cat)}
                                            style={{
                                                backgroundColor: selectedMerchant.category === cat ? COLORS.primary : '#ddd',
                                                padding: 8,
                                                margin: 4,
                                                borderRadius: 5
                                            }}
                                        >
                                            <Text style={{ color: selectedMerchant.category === cat ? '#fff' : '#000', fontSize: 10 }}>{cat}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>

                            {selectedMerchant.count > 10 && (
                                <View style={{ alignItems: 'center', marginBottom: 20 }}>
                                    <Text style={{ fontWeight: 'bold', marginBottom: 10 }}>SPENDING DISTRIBUTION</Text>
                                    {/* Placeholder chart logic - normally would distribute by category or time */}
                                    <PieChart
                                        data={[{
                                            name: selectedMerchant.name,
                                            population: selectedMerchant.total,
                                            color: COLORS.error,
                                            legendFontColor: COLORS.text,
                                            legendFontSize: 12
                                        }]}
                                        width={Dimensions.get('window').width - 40}
                                        height={100}
                                        chartConfig={{ color: () => COLORS.primary }}
                                        accessor="population"
                                        backgroundColor="transparent"
                                        paddingLeft="15"
                                        absolute
                                    />
                                </View>
                            )}

                            <FlatList
                                data={selectedMerchant.transactions}
                                keyExtractor={(_, i) => i.toString()}
                                renderItem={({ item }) => (
                                    <View style={[STYLES.card, { padding: 10, marginBottom: 5 }]}>
                                        <Text>{item.date} - ₹{item.withdrawal || item.deposit}</Text>
                                    </View>
                                )}
                            />

                            <TouchableOpacity onPress={() => setSelectedMerchant(null)} style={[STYLES.button, { marginTop: 20 }]}>
                                <Text style={STYLES.buttonText}>CLOSE</Text>
                            </TouchableOpacity>
                        </>
                    )}
                </View>
            </Modal>

            <TouchableOpacity onPress={() => router.push('/dashboard')} style={{ marginTop: 20, alignItems: 'center' }}>
                <Text style={{ textDecorationLine: 'underline', color: COLORS.primary }}>Back to Dashboard</Text>
            </TouchableOpacity>
        </View>
    );
}

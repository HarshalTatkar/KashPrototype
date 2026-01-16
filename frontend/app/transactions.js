import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, Modal, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { collection, query, getDocs, doc, updateDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';

export default function Transactions() {
    const { user } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [selectedTx, setSelectedTx] = useState(null);
    const [editName, setEditName] = useState('');
    const [editCategory, setEditCategory] = useState('');
    const [modalVisible, setModalVisible] = useState(false);

    useEffect(() => {
        if (user) fetchData();
    }, [user]);

    const fetchData = async () => {
        const q = query(collection(db, 'users', user.uid, 'transactions'), orderBy('date', 'desc'));
        const snapshot = await getDocs(q);
        const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTransactions(docs);
    };

    const openEdit = (tx) => {
        setSelectedTx(tx);
        setEditName(tx.narration || ''); // Using narration as Payor/Payee name initially
        setEditCategory(tx.category || 'Uncategorized');
        setModalVisible(true);
    };

    const saveEdit = async () => {
        if (!selectedTx) return;
        try {
            const ref = doc(db, 'users', user.uid, 'transactions', selectedTx.id);
            await updateDoc(ref, {
                narration: editName,
                category: editCategory
            });

            // Update local state
            setTransactions(prev => prev.map(t =>
                t.id === selectedTx.id ? { ...t, narration: editName, category: editCategory } : t
            ));
            setModalVisible(false);
        } catch (err) {
            Alert.alert("Error", "Failed to update transaction");
        }
    };

    const renderItem = ({ item }) => (
        <TouchableOpacity onPress={() => openEdit(item)} style={STYLES.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: 'bold' }}>{item.date}</Text>
                    <Text numberOfLines={1}>{item.narration}</Text>
                    <Text style={{ fontSize: 10, color: COLORS.textLight }}>{item.category}</Text>
                </View>
                <View>
                    {item.deposit ? (
                        <Text style={{ color: COLORS.success, fontWeight: 'bold' }}>+₹{item.deposit}</Text>
                    ) : (
                        <Text style={{ color: COLORS.error, fontWeight: 'bold' }}>-₹{item.withdrawal}</Text>
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={STYLES.container}>
            <Text style={STYLES.heading}>TRANSACTIONS</Text>
            <FlatList
                data={transactions}
                renderItem={renderItem}
                keyExtractor={item => item.id}
            />

            <Modal visible={modalVisible} animationType="slide" transparent>
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
                    <View style={[STYLES.card, { backgroundColor: COLORS.surface }]}>
                        <Text style={STYLES.heading}>EDIT TRANSACTION</Text>

                        <Text style={styles.label}>PAYOR/PAYEE</Text>
                        <TextInput style={STYLES.input} value={editName} onChangeText={setEditName} />

                        <Text style={styles.label}>CATEGORY</Text>
                        <TextInput style={STYLES.input} value={editCategory} onChangeText={setEditCategory} />

                        <TouchableOpacity onPress={saveEdit} style={STYLES.button}>
                            <Text style={STYLES.buttonText}>SAVE CHANGES</Text>
                        </TouchableOpacity>

                        <TouchableOpacity onPress={() => setModalVisible(false)} style={[STYLES.button, { backgroundColor: COLORS.error }]}>
                            <Text style={STYLES.buttonText}>CANCEL</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    label: { fontSize: 12, fontWeight: 'bold', marginBottom: 5 }
});

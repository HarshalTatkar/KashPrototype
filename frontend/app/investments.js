import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, Modal } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { collection, query, getDocs, addDoc, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';

export default function Investments() {
    const { user } = useAuth();
    const [items, setItems] = useState([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [form, setForm] = useState({ type: 'DEBT', name: '', amount: '' }); // Type: DEBT or INVESTMENT

    useEffect(() => {
        if (user) fetchItems();
    }, [user]);

    const fetchItems = async () => {
        const q = query(collection(db, 'users', user.uid, 'assets'));
        const snapshot = await getDocs(q);
        setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };

    const saveItem = async () => {
        if (!form.name || !form.amount) return;
        try {
            await addDoc(collection(db, 'users', user.uid, 'assets'), form);
            setModalVisible(false);
            fetchItems();
            setForm({ type: 'DEBT', name: '', amount: '' });
        } catch (e) {
            console.error(e);
        }
    };

    const deleteItem = async (id) => {
        await deleteDoc(doc(db, 'users', user.uid, 'assets', id));
        fetchItems();
    };

    const renderItem = ({ item }) => (
        <View style={STYLES.card}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                    <Text style={{ fontWeight: 'bold', color: item.type === 'DEBT' ? COLORS.error : COLORS.success }}>
                        {item.type}
                    </Text>
                    <Text style={{ fontSize: 16 }}>{item.name}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ fontWeight: 'bold' }}>₹{item.amount}</Text>
                    <TouchableOpacity onPress={() => deleteItem(item.id)}>
                        <Text style={{ color: COLORS.error, fontSize: 10, marginTop: 5 }}>DELETE</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </View>
    );

    return (
        <View style={STYLES.container}>
            <Text style={STYLES.heading}>DEBTS & INVESTMENTS</Text>

            <TouchableOpacity
                style={[STYLES.button, { backgroundColor: COLORS.secondary }]}
                onPress={() => setModalVisible(true)}
            >
                <Text style={STYLES.buttonText}>+ ADD NEW ENTRY</Text>
            </TouchableOpacity>

            <FlatList
                data={items}
                renderItem={renderItem}
                keyExtractor={item => item.id}
            />

            <Modal visible={modalVisible} transparent animationType="slide">
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }}>
                    <View style={[STYLES.card, { backgroundColor: COLORS.surface }]}>
                        <Text style={STYLES.heading}>NEW ENTRY</Text>

                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 }}>
                            <TouchableOpacity
                                onPress={() => setForm({ ...form, type: 'DEBT' })}
                                style={[STYLES.button, { flex: 1, marginRight: 5, backgroundColor: form.type === 'DEBT' ? COLORS.error : '#ccc' }]}
                            >
                                <Text style={STYLES.buttonText}>DEBT</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => setForm({ ...form, type: 'INVESTMENT' })}
                                style={[STYLES.button, { flex: 1, marginLeft: 5, backgroundColor: form.type === 'INVESTMENT' ? COLORS.success : '#ccc' }]}
                            >
                                <Text style={STYLES.buttonText}>INVESTMENT</Text>
                            </TouchableOpacity>
                        </View>

                        <TextInput
                            style={STYLES.input}
                            placeholder="Name (e.g. Home Loan)"
                            value={form.name}
                            onChangeText={t => setForm({ ...form, name: t })}
                        />
                        <TextInput
                            style={STYLES.input}
                            placeholder="Amount (₹)"
                            keyboardType="numeric"
                            value={form.amount}
                            onChangeText={t => setForm({ ...form, amount: t })}
                        />

                        <TouchableOpacity onPress={saveItem} style={STYLES.button}>
                            <Text style={STYLES.buttonText}>SAVE</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setModalVisible(false)} style={{ alignItems: 'center' }}>
                            <Text>CANCEL</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        </View>
    );
}

import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { collection, getDocs, addDoc, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';

export default function Taxes() {
    const { user } = useAuth();
    const [deadlines, setDeadlines] = useState([]);
    const [newDeadline, setNewDeadline] = useState({ title: '', date: '' });

    useEffect(() => {
        if (user) fetchDeadlines();
    }, [user]);

    const fetchDeadlines = async () => {
        const sn = await getDocs(collection(db, 'users', user.uid, 'deadlines'));
        setDeadlines(sn.docs.map(d => ({ id: d.id, ...d.data() })));
    };

    const addDeadline = async () => {
        if (!newDeadline.title || !newDeadline.date) return;
        await addDoc(collection(db, 'users', user.uid, 'deadlines'), newDeadline);

        // Schedule Notification
        // Dynamic import to avoid cycles or simple import at top
        const { scheduleDeadlineNotification } = require('../utils/Notifications');
        scheduleDeadlineNotification(newDeadline.title, newDeadline.date);

        setNewDeadline({ title: '', date: '' });
        fetchDeadlines();
    };

    const deleteDeadline = async (id) => {
        await deleteDoc(doc(db, 'users', user.uid, 'deadlines', id));
        fetchDeadlines();
    };

    return (
        <View style={STYLES.container}>
            <Text style={STYLES.heading}>TAX COMPLIANCE</Text>

            <View style={STYLES.card}>
                <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>QUICK TIPS</Text>
                <Text>• Section 80C limit is ₹1.5 Lakh.</Text>
                <Text>• File ITR before July 31st to avoid penalties.</Text>
                <Text>• Check 26AS for tax credits.</Text>
            </View>

            <Text style={[STYLES.heading, { fontSize: 18 }]}>DEADLINES</Text>

            <View style={[STYLES.card, { backgroundColor: COLORS.surface }]}>
                <TextInput
                    style={STYLES.input}
                    placeholder="Title (e.g. Advance Tax)"
                    value={newDeadline.title}
                    onChangeText={t => setNewDeadline({ ...newDeadline, title: t })}
                />
                <TextInput
                    style={STYLES.input}
                    placeholder="Date (DD/MM/YYYY)"
                    value={newDeadline.date}
                    onChangeText={t => setNewDeadline({ ...newDeadline, date: t })}
                />
                <TouchableOpacity onPress={addDeadline} style={STYLES.button}>
                    <Text style={STYLES.buttonText}>ADD DEADLINE</Text>
                </TouchableOpacity>
            </View>

            <FlatList
                data={deadlines}
                keyExtractor={i => i.id}
                renderItem={({ item }) => (
                    <View style={[STYLES.card, { flexDirection: 'row', justifyContent: 'space-between', padding: 10 }]}>
                        <Text>{item.title} - {item.date}</Text>
                        <TouchableOpacity onPress={() => deleteDeadline(item.id)}>
                            <Text style={{ color: COLORS.error, fontWeight: 'bold' }}>X</Text>
                        </TouchableOpacity>
                    </View>
                )}
            />
        </View>
    );
}

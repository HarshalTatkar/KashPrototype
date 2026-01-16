import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';

export default function Profile() {
    const { user } = useAuth();
    const [profile, setProfile] = useState({
        name: '',
        email: user?.email || '',
        salary: '',
        cibil: '',
        accountBalance: '',
    });

    useEffect(() => {
        if (user) fetchProfile();
    }, [user]);

    const fetchProfile = async () => {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            setProfile({ ...profile, ...docSnap.data() });
        }
    };

    const saveProfile = async () => {
        try {
            await setDoc(doc(db, 'users', user.uid), profile, { merge: true });
            Alert.alert("Success", "Profile Updated");
        } catch (err) {
            Alert.alert("Error", err.message);
        }
    };

    return (
        <ScrollView style={STYLES.container}>
            <Text style={STYLES.heading}>USER PROFILE</Text>

            <View style={STYLES.card}>
                <Field label="FULL NAME" value={profile.name} onChange={(t) => setProfile({ ...profile, name: t })} />
                <Field label="MONTHLY SALARY (₹)" value={profile.salary?.toString()} onChange={(t) => setProfile({ ...profile, salary: t })} keyboardType="numeric" />
                <Field label="CIBIL SCORE" value={profile.cibil?.toString()} onChange={(t) => setProfile({ ...profile, cibil: t })} keyboardType="numeric" />
                <Field label="CURRENT ACCOUNT BALANCE (₹)" value={profile.accountBalance?.toString()} onChange={(t) => setProfile({ ...profile, accountBalance: t })} keyboardType="numeric" />

                <View style={{ marginBottom: 15 }}>
                    <Text style={{ fontSize: 12, fontWeight: 'bold' }}>EMAIL</Text>
                    <Text style={{ fontSize: 16 }}>{profile.email}</Text>
                </View>

                <TouchableOpacity onPress={saveProfile} style={STYLES.button}>
                    <Text style={STYLES.buttonText}>UPDATE PROFILE</Text>
                </TouchableOpacity>
            </View>
        </ScrollView>
    );
}

const Field = ({ label, value, onChange, keyboardType }) => (
    <View style={{ marginBottom: 15 }}>
        <Text style={{ fontSize: 12, fontWeight: 'bold', marginBottom: 5 }}>{label}</Text>
        <TextInput
            style={STYLES.input}
            value={value}
            onChangeText={onChange}
            keyboardType={keyboardType}
        />
    </View>
);

import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';

export default function Recommendations() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [recs, setRecs] = useState([]);

    useEffect(() => {
        if (user) generateRecommendations();
    }, [user]);

    const generateRecommendations = async () => {
        try {
            // Fetch all data
            const profileSnap = await getDoc(doc(db, 'users', user.uid));
            const profile = profileSnap.exists() ? profileSnap.data() : {};

            const assetsSnap = await getDocs(collection(db, 'users', user.uid, 'assets'));
            const assets = assetsSnap.docs.map(d => d.data());

            const txSnap = await getDocs(collection(db, 'users', user.uid, 'transactions'));
            let income = 0; // Derived from transactions if salary not set
            txSnap.forEach(d => {
                if (d.data().deposit) income += parseFloat(d.data().deposit);
            });

            const derivedSalary = profile.salary ? parseFloat(profile.salary) : (income / 3); // Approx monthly if parsed 3 months data

            const debts = assets.filter(a => a.type === 'DEBT').reduce((acc, curr) => acc + parseFloat(curr.amount), 0);
            const investments = assets.filter(a => a.type === 'INVESTMENT').reduce((acc, curr) => acc + parseFloat(curr.amount), 0);
            const cibil = profile.cibil ? parseInt(profile.cibil) : 0;

            const rules = [];

            // Rule 1: Debt to Income
            if (debts > (derivedSalary * 6)) {
                rules.push({
                    type: 'CRITICAL',
                    text: 'Your debt is dangerously high (> 6 months salary). Focus strictly on repayment.'
                });
            }

            // Rule 2: Investment Ratio
            if (investments < (derivedSalary * 3)) {
                rules.push({
                    type: 'ADVICE',
                    text: 'Emergency fund low. Aim to have at least 3 months of salary in liquid investments.'
                });
            }

            // Rule 3: CIBIL
            if (cibil > 0 && cibil < 700) {
                rules.push({
                    type: 'WARNING',
                    text: 'Credit score is low (<700). Avoid new loans and pay credit card bills in full.'
                });
            } else if (cibil === 0) {
                rules.push({
                    type: 'INFO',
                    text: 'Update your CIBIL score in Profile for better recommendations.'
                });
            }

            // Rule 4: General Tax
            rules.push({
                type: 'INFO',
                text: 'Ensure you maximize Section 80C deductions (PPF, ELSS, Insurance).'
            });

            if (rules.length === 0) {
                rules.push({ type: 'SUCCESS', text: 'Files look good! Keep maintaining your healthy financial habits.' });
            }

            setRecs(rules);

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    if (loading) return <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />;

    return (
        <ScrollView style={STYLES.container}>
            <Text style={STYLES.heading}>AI RECOMMENDATIONS</Text>

            {recs.map((r, i) => (
                <View key={i} style={[STYLES.card, { borderLeftWidth: 10, borderLeftColor: getColor(r.type) }]}>
                    <Text style={{ fontWeight: 'bold', color: getColor(r.type), marginBottom: 5 }}>{r.type}</Text>
                    <Text style={{ fontSize: 16 }}>{r.text}</Text>
                </View>
            ))}
        </ScrollView>
    );
}

const getColor = (type) => {
    switch (type) {
        case 'CRITICAL': return COLORS.error;
        case 'WARNING': return '#e67e22'; // Orange
        case 'ADVICE': return COLORS.accent;
        case 'SUCCESS': return COLORS.success;
        default: return COLORS.textLight;
    }
};

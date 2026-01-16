import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { collection, query, getDocs, doc, getDoc, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { COLORS, STYLES } from '../constants/Theme';
import { LineChart, PieChart } from 'react-native-chart-kit';

export default function Dashboard() {
    const { user, logout } = useAuth();
    const router = useRouter();
    const [loading, setLoading] = useState(true);

    const [metrics, setMetrics] = useState({
        income: 0,
        expense: 0,
        netFlow: 0,
        baseBalance: 0,
        currentBalance: 0,
        totalInvestments: 0,
        totalDebt: 0,
        netWorth: 0,
        transactionCount: 0,
        timeline: [],
        categoryData: []
    });

    useEffect(() => {
        if (user) loadData();
    }, [user]);

    const loadData = async () => {
        try {
            // 1. Profile Data
            const profileSnap = await getDoc(doc(db, 'users', user.uid));
            const profile = profileSnap.exists() ? profileSnap.data() : {};
            const baseBalance = parseFloat(profile.accountBalance || 0);

            // 2. Assets & Liabilities
            const assetsSnap = await getDocs(collection(db, 'users', user.uid, 'assets'));
            let investments = 0;
            let debt = 0;
            assetsSnap.forEach(d => {
                const val = parseFloat(d.data().amount || 0);
                if (d.data().type === 'DEBT') debt += val;
                else investments += val;
            });

            // 3. Transactions
            const txRef = collection(db, 'users', user.uid, 'transactions');
            const txSnap = await getDocs(query(txRef));

            let income = 0;
            let expense = 0;
            let count = 0;

            let docsRef = [];
            txSnap.forEach((doc) => {
                const data = doc.data();
                docsRef.push(data);
                const amt = parseFloat(data.deposit || data.withdrawal || 0);
                if (data.deposit) income += amt;
                else expense += amt;
                count++;
            });

            const netFlow = income - expense;
            const currentBalance = baseBalance; // Account Balance is already the latest
            const netWorth = currentBalance + investments - debt;

            // 4. Monthly Timeline Calculation
            // Group tx by Month-Year
            const monthGroups = {};
            const parseDate = (d) => {
                if (!d) return new Date(0);
                const parts = d.split('/');
                if (parts.length !== 3) return new Date(0);

                const [dd, mm, yy] = parts;
                const year = yy.length === 2 ? `20${yy}` : yy;
                return new Date(`${year}-${mm}-${dd}`);
            };

            const sortedTx = [...docsRef].sort((a, b) => parseDate(b.date) - parseDate(a.date));

            sortedTx.forEach(tx => {
                const d = parseDate(tx.date);
                const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
                if (!monthGroups[key]) {
                    // First one found is the latest for that month (since sorted desc)
                    monthGroups[key] = tx.balance || 0;
                }
            });

            const timeline = Object.keys(monthGroups).map(k => ({
                month: k,
                balance: monthGroups[k]
            })).reverse();

            // If no monthly data but we have current, show current
            if (timeline.length === 0 && currentBalance) {
                timeline.push({ month: 'Current', balance: currentBalance });
            }

            // 5. Category Breakdown (Expenses Only)
            const catGroups = {};
            sortedTx.forEach(tx => {
                // Only count withdrawals/expenses
                if (tx.withdrawal || (tx.type === 'DEBIT' && !tx.deposit)) {
                    // Default to 'Uncategorized' if missing
                    const cat = tx.category || 'Uncategorized';
                    const amt = parseFloat(tx.withdrawal || tx.amount || 0);
                    if (!catGroups[cat]) catGroups[cat] = 0;
                    catGroups[cat] += amt;
                }
            });

            const totalExpenseVal = Object.values(catGroups).reduce((a, b) => a + b, 0);

            // Colors for categories
            const CHART_COLORS = [
                '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF', '#FF9F40', '#C9CBCF', '#E7E9ED', '#71B37C'
            ];

            const categoryData = Object.keys(catGroups).map((cat, index) => {
                const amount = catGroups[cat];
                const percentage = totalExpenseVal > 0 ? ((amount / totalExpenseVal) * 100).toFixed(0) : 0;

                return {
                    name: `${cat.toUpperCase()} (${percentage}%)`,
                    population: Math.round(amount),
                    color: CHART_COLORS[index % CHART_COLORS.length],
                    legendFontColor: "#000000",
                    legendFontSize: 12,
                    legendFontWeight: "bold"
                };
            }).sort((a, b) => b.population - a.population);

            setMetrics({
                income,
                expense,
                netFlow,
                baseBalance,
                currentBalance,
                totalInvestments: investments,
                totalDebt: debt,
                netWorth,
                transactionCount: count,
                timeline,
                categoryData
            });

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const navItems = [
        { label: 'Upload', route: '/upload' },
        { label: 'Transactions', route: '/transactions' },
        { label: 'Merchants', route: '/merchants' },
        { label: 'Profile', route: '/profile' },
        { label: 'Debts/Inv', route: '/investments' },
        { label: 'Tax', route: '/taxes' },
        { label: 'Advice', route: '/recommendations' },
    ];

    if (loading) return <ActivityIndicator size="large" color={COLORS.primary} style={{ flex: 1 }} />;

    return (
        <ScrollView style={STYLES.container}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 }}>
                <Text style={STYLES.heading}>FINANCIAL PARAMETERS</Text>
                <TouchableOpacity onPress={logout}>
                    <Text style={{ color: COLORS.error, fontWeight: 'bold' }}>LOGOUT</Text>
                </TouchableOpacity>
            </View>

            <View style={STYLES.card}>
                <Text style={styles.sectionHeader}>LIQUIDITY</Text>
                <MetricRow label="Current Balance" value={metrics.currentBalance} />
                <MetricRow label="Total Income" value={metrics.income} color={COLORS.success} />
                <MetricRow label="Total Expense" value={metrics.expense} color={COLORS.error} />
                <MetricRow label="Net Flow" value={metrics.netFlow} />
            </View>

            <View style={STYLES.card}>
                <Text style={styles.sectionHeader}>MONTHLY BALANCE TIMELINE</Text>
                {metrics.timeline && metrics.timeline.length > 0 ? (
                    <View style={{ alignItems: 'center' }}>
                        <LineChart
                            data={{
                                labels: metrics.timeline.map(t => t.month.split(' ')[0]), // Just Month name
                                datasets: [{
                                    data: metrics.timeline.map(t => t.balance)
                                }]
                            }}
                            width={Dimensions.get('window').width - 60} // from react-native
                            height={220}
                            yAxisLabel="₹"
                            yAxisInterval={1}
                            chartConfig={{
                                backgroundColor: "#ffffff",
                                backgroundGradientFrom: "#ffffff",
                                backgroundGradientTo: "#ffffff",
                                decimalPlaces: 0,
                                color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                                labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                                style: {
                                    borderRadius: 16
                                },
                                propsForDots: {
                                    r: "4",
                                    strokeWidth: "2",
                                    stroke: COLORS.primary
                                }
                            }}
                            bezier
                            style={{
                                marginVertical: 8,
                                borderRadius: 16
                            }}
                        />
                    </View>
                ) : (
                    <Text style={{ textAlign: 'center', color: '#888' }}>No historical data available</Text>
                )}
            </View>

            <View style={STYLES.card}>
                <Text style={styles.sectionHeader}>EXPENSE BREAKDOWN</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {metrics.categoryData && metrics.categoryData.length > 0 ? (
                        <View style={{ marginRight: 20, alignItems: 'center' }}>
                            <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>ALL EXPENSES</Text>
                            <PieChart
                                data={metrics.categoryData}
                                width={Dimensions.get('window').width - 60}
                                height={220}
                                chartConfig={{
                                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                                }}
                                accessor="population"
                                backgroundColor="transparent"
                                paddingLeft="15"
                                absolute
                            />
                        </View>
                    ) : (
                        <Text style={{ textAlign: 'center', color: '#888', width: Dimensions.get('window').width - 60 }}>No expense data available</Text>
                    )}

                    {metrics.categoryDataClean && metrics.categoryDataClean.length > 0 && (
                        <View style={{ alignItems: 'center' }}>
                            <Text style={{ fontWeight: 'bold', marginBottom: 5 }}>CATEGORIZED ONLY</Text>
                            <PieChart
                                data={metrics.categoryDataClean}
                                width={Dimensions.get('window').width - 60}
                                height={220}
                                chartConfig={{
                                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                                }}
                                accessor="population"
                                backgroundColor="transparent"
                                paddingLeft="15"
                                absolute
                            />
                        </View>
                    )}
                </ScrollView>
            </View>

            <View style={STYLES.card}>
                <Text style={styles.sectionHeader}>NET WORTH</Text>
                <MetricRow label="Total Assets (Investments)" value={metrics.totalInvestments} color={COLORS.success} />
                <MetricRow label="Total Liabilities (Debt)" value={metrics.totalDebt} color={COLORS.error} />
                <View style={styles.divider} />
                <MetricRow label="Est. Net Worth" value={metrics.netWorth} bold />
            </View>

            <View style={STYLES.card}>
                <Text style={styles.sectionHeader}>META DATA</Text>
                <View style={styles.row}>
                    <Text>Total Transactions</Text>
                    <Text style={{ fontWeight: 'bold' }}>{metrics.transactionCount}</Text>
                </View>
                <View style={styles.row}>
                    <Text>Initial Account Balance</Text>
                    <Text>₹{metrics.baseBalance.toFixed(2)}</Text>
                </View>
            </View>

            <Text style={[STYLES.heading, { fontSize: 18, marginTop: 10 }]}>NAVIGATION</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {navItems.map((item, i) => (
                    <TouchableOpacity
                        key={i}
                        onPress={() => router.push(item.route)}
                        style={{
                            backgroundColor: COLORS.secondary,
                            padding: 10,
                            marginRight: 10,
                            marginBottom: 10,
                            borderRadius: 5
                        }}
                    >
                        <Text style={{ color: '#fff', fontSize: 12 }}>{item.label}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            {/* Footer Upload Button if no data */}
            {metrics.transactionCount === 0 && (
                <TouchableOpacity onPress={() => router.push('/upload')} style={[STYLES.button, { marginTop: 20 }]}>
                    <Text style={STYLES.buttonText}>UPLOAD STATEMENT</Text>
                </TouchableOpacity>
            )}
        </ScrollView>
    );
}

const MetricRow = ({ label, value, color, bold }) => (
    <View style={styles.row}>
        <Text style={{ color: COLORS.textLight }}>{label}</Text>
        <Text style={{
            fontWeight: bold ? 'bold' : 'normal',
            fontSize: bold ? 18 : 14,
            color: color || COLORS.text
        }}>
            ₹{value?.toFixed(2)}
        </Text>
    </View>
);

const styles = StyleSheet.create({
    sectionHeader: {
        fontWeight: 'bold',
        marginBottom: 10,
        backgroundColor: '#eee',
        padding: 5,
        fontSize: 12
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10
    },
    divider: {
        height: 1,
        backgroundColor: '#000',
        marginVertical: 5
    }
});

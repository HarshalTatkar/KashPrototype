import { Slot, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { COLORS } from '../constants/Theme';
import { StatusBar } from 'expo-status-bar';
import { registerForPushNotificationsAsync } from '../utils/Notifications';

const ProtectedRoute = () => {
    const { user, loading } = useAuth();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;

        const inAuthGroup = segments[0] === '(auth)'; // If we group logic, but here index is login

        if (!user && segments[0] !== 'index') {
            // Not logged in and not on login page
            router.replace('/');
        } else if (user && segments[0] === 'index') {
            // Logged in and on login page
            router.replace('/dashboard');
        }
    }, [user, loading, segments]);

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
                <ActivityIndicator size="large" color={COLORS.primary} />
            </View>
        );
    }

    return <Slot />;
};

export default function RootLayout() {
    useEffect(() => {
        registerForPushNotificationsAsync();
    }, []);

    return (
        <AuthProvider>
            <StatusBar style="dark" />
            <ProtectedRoute />
        </AuthProvider>
    );
}

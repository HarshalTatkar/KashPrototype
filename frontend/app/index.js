import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { COLORS, STYLES, FONTS } from '../constants/Theme';

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLogin, setIsLogin] = useState(true);

    const { login, signup } = useAuth();
    const router = useRouter();

    const handleAuth = async () => {
        setError('');
        try {
            if (isLogin) {
                await login(email, password);
            } else {
                await signup(email, password);
            }
            router.replace('/dashboard');
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <View style={STYLES.container}>
            <View style={[STYLES.card, { marginTop: 50 }]}>
                <Text style={[STYLES.heading, { textAlign: 'center' }]}>
                    {isLogin ? 'SECURE LOGIN' : 'NEW ACCOUNT'}
                </Text>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>IDENTIFIER (EMAIL)</Text>
                    <TextInput
                        style={STYLES.input}
                        placeholder="Enter secure email..."
                        placeholderTextColor={COLORS.textLight}
                        value={email}
                        onChangeText={setEmail}
                        autoCapitalize="none"
                    />
                </View>

                <View style={styles.inputGroup}>
                    <Text style={styles.label}>ACCESS CODE (PASSWORD)</Text>
                    <TextInput
                        style={STYLES.input}
                        placeholder="Enter code..."
                        placeholderTextColor={COLORS.textLight}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                    />
                </View>

                {error ? <Text style={styles.errorText}>ERR: {error}</Text> : null}

                <Pressable
                    style={({ pressed }) => [
                        STYLES.button,
                        pressed && { opacity: 0.8, transform: [{ translateY: 2 }] }
                    ]}
                    onPress={handleAuth}
                >
                    <Text style={STYLES.buttonText}>
                        {isLogin ? 'AUTHENTICATE' : 'REGISTER'}
                    </Text>
                </Pressable>

                <TouchableOpacity onPress={() => setIsLogin(!isLogin)} style={{ marginTop: 20 }}>
                    <Text style={{ textAlign: 'center', color: COLORS.accent, textDecorationLine: 'underline' }}>
                        {isLogin ? 'NO CREDENTIALS? APPLY HERE' : 'HAS CREDENTIALS? LOGIN'}
                    </Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    inputGroup: {
        marginBottom: 10,
    },
    label: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 5,
        letterSpacing: 1,
    },
    errorText: {
        color: COLORS.error,
        marginBottom: 10,
        fontWeight: 'bold',
        borderWidth: 1,
        borderColor: COLORS.error,
        padding: 5,
        textAlign: 'center'
    }
});

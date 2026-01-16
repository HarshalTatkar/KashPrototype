import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
});

export async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }
        if (finalStatus !== 'granted') {
            console.log('Failed to get push token for push notification!');
            return;
        }
        // token = (await Notifications.getExpoPushTokenAsync()).data;
    } else {
        // console.log('Must use physical device for Push Notifications');
    }

    return token;
}

export async function scheduleDeadlineNotification(title, dateString) {
    // Parse DD/MM/YYYY
    const [day, month, year] = dateString.split('/');
    const date = new Date(year, month - 1, day);

    // Check if date is in future
    if (date > new Date()) {
        // Schedule for 9 AM on that day
        date.setHours(9, 0, 0);

        // If date is very soon, trigger immediately for demo? No, stick to schedule.
        // Scheduling requires seconds from now in Expo if not using Calendar trigger
        const seconds = (date.getTime() - new Date().getTime()) / 1000;

        if (seconds > 0) {
            await Notifications.scheduleNotificationAsync({
                content: {
                    title: "Deadline Reminder",
                    body: `Today is the deadline for: ${title}`,
                },
                trigger: { seconds: seconds },
            });
        }
    }
}

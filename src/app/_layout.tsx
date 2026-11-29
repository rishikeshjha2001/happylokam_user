
import { Stack } from "expo-router";
import { View, Text, StyleSheet, Animated, Dimensions, Easing } from "react-native";
import { useEffect, useState, useRef } from "react";
import * as SplashScreen from "expo-splash-screen";
import OtaSync from "../services/otaSync";
import RoomDatabase from "../services/roomDatabase";
import { registerForPushNotifications } from "../services/pushNotifications";

SplashScreen.preventAutoHideAsync();

const { width, height } = Dimensions.get("window");

export default function RootLayout() {
  const [isAppReady, setIsAppReady] = useState(false);
  
  // Animation Values
  const circleScale = useRef(new Animated.Value(0)).current;
  const textTranslateY = useRef(new Animated.Value(50)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const screenTranslateY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    async function prepare() {
      try {
        // Removes legacy test bookings, wallet activity and cached feeds from
        // prior app versions while preserving the signed-in user account.
        await RoomDatabase.migrateOperationalCache('2026-11-20-clean-reset-v3');
        // Start automatic silent cloud sync (Instagram style background updates)
        OtaSync.startAutoSync();
        // Register device push notifications
        void registerForPushNotifications();
        // Download compatible OTA code in the background. It becomes active on
        // the next launch rather than disrupting someone mid-booking.
        void OtaSync.checkForCodeUpdate();
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (e) {
        console.warn(e);
      } finally {
        SplashScreen.hideAsync();
        startCinematicSplash();
        setTimeout(() => setIsAppReady(true), 1800);
      }
    }
    prepare();
  }, []);

  const startCinematicSplash = () => {
    Animated.sequence([
      // 1. Glowing circle pop
      Animated.spring(circleScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      // 2. Text slide up and fade in
      Animated.parallel([
        Animated.spring(textTranslateY, {
          toValue: 0,
          friction: 8,
          tension: 50,
          useNativeDriver: true,
        }),
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        })
      ]),
      // 3. Tagline fade in
      Animated.timing(taglineOpacity, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      // 4. Hold for user to read
      Animated.delay(1200),
      // 5. Circle explodes to cover screen while screen slides up
      Animated.parallel([
        Animated.timing(circleScale, {
          toValue: 30,
          duration: 600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(screenTranslateY, {
          toValue: -height,
          duration: 600,
          delay: 150,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        })
      ])
    ]).start(() => {
      setIsAppReady(true);
    });
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#ffffff" }}>
      <Stack
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
          fullScreenGestureEnabled: true,
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="item-detail" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="personal-info" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="favorites" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="notifications" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="settings" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="wallet" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="addresses" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="help-support" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="privacy-security" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="booking-detail" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="coupons" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="event-planner" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="city-experiences" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="ticket-wallet" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="vendor-spotlight" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="subcategories" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="subcategory-items" options={{ animation: "slide_from_right" }} />
        <Stack.Screen name="ai" options={{ presentation: "transparentModal", animation: "fade" }} />
      </Stack>

      {!isAppReady && (
        <Animated.View style={[
          StyleSheet.absoluteFill,
          { 
            backgroundColor: "#ffffff", // Pure White Background
            justifyContent: "center", 
            alignItems: "center",
            transform: [{ translateY: screenTranslateY }],
            zIndex: 9999
          }
        ]}>
          
          {/* Subtle Outer Celebration Ring */}
          <Animated.View style={{
            position: "absolute",
            width: 320,
            height: 320,
            borderRadius: 160,
            backgroundColor: "rgba(225, 29, 72, 0.08)",
            borderWidth: 1.5,
            borderColor: "rgba(225, 29, 72, 0.2)",
            transform: [{ scale: circleScale }],
          }} />

          {/* Dark Rose-600 Glowing Animated Circular Background with Light Center */}
          <Animated.View style={{
            position: "absolute",
            width: 200,
            height: 200,
            borderRadius: 100,
            backgroundColor: "rgba(225, 29, 72, 0.18)", // Dark rose-600 circular radiance
            borderWidth: 2,
            borderColor: "rgba(190, 18, 60, 0.35)",
            transform: [{ scale: circleScale }],
            shadowColor: "#e11d48",
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.35,
            shadowRadius: 35,
            elevation: 14,
          }} />

          {/* Masked Text Reveal - Official Rose-600 happylokam */}
          <View style={{ overflow: "hidden", padding: 10, alignItems: 'center' }}>
            <Animated.Text style={{ 
              fontSize: 52, 
              fontWeight: "900", 
              color: "#e11d48", // Rose 600 happylokam
              letterSpacing: -1.5,
              transform: [{ translateY: textTranslateY }],
              opacity: textOpacity
            }}>
              happylokam
            </Animated.Text>
          </View>

          {/* Advanced Luxury Tagline Pill */}
          <Animated.View style={{
            opacity: taglineOpacity,
            marginTop: 8,
            backgroundColor: "#f8fafc",
            paddingHorizontal: 16,
            paddingVertical: 6,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: "#e2e8f0",
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.05,
            shadowRadius: 6,
            elevation: 2,
          }}>
            <Text style={{ 
              fontSize: 11, 
              color: "#0f172a", // Black text
              textAlign: "center", 
              fontWeight: "900",
              letterSpacing: 2.5,
              textTransform: "uppercase",
            }}>
              Extraordinary Celebrations
            </Text>
          </Animated.View>
          
        </Animated.View>
      )}
    </View>
  );
}

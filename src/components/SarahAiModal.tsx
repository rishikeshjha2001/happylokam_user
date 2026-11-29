import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X, Send, Sparkles, RefreshCw, ChevronRight, MapPin, Star } from 'lucide-react-native';
import { router } from 'expo-router';
import { chatWithSarahAI, getSarahQuickPrompts } from '../services/api';

const { width, height } = Dimensions.get('window');

export interface SarahListingCard {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  subCategory?: string;
  price: number;
  priceUnit?: string;
  image: string;
  location?: string;
  rating?: number;
  badge?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedCards?: SarahListingCard[];
  suggestedQuestions?: string[];
}

interface SarahAiModalProps {
  visible: boolean;
  onClose: () => void;
  initialQuery?: string;
  userCity?: string;
}

export default function SarahAiModal({
  visible,
  onClose,
  initialQuery = '',
  userCity = 'Patna',
}: SarahAiModalProps) {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      content:
        `Namaste! I am Sarah AI, your dedicated luxury celebration concierge at happylokam. 🌹✨\n\nI can help you plan grand weddings, milestone birthdays, cocktail evenings, or festive pujas in ${userCity} and across India with verified venues, royal feasts, high-bass DJs, and 4K cinema.\n\nWhat special celebration are you planning today?`,
      timestamp: 'Just now',
      suggestedQuestions: [
        '300-guest wedding in Patna under ₹3 Lakhs',
        'Top AC banquet halls with lawn',
        'Bachelor party with high-bass DJ & pyro',
        'How does the 20% token deposit work?',
      ],
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quickPrompts, setQuickPrompts] = useState<any[]>([]);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    getSarahQuickPrompts().then((res) => {
      if (res && res.prompts && res.prompts.length > 0) {
        setQuickPrompts(res.prompts);
      } else {
        setQuickPrompts([
          { id: 'p1', label: '💍 300-Guest Wedding', query: 'AC banquet hall in Patna for 300 guests with pure veg food under 2.5 lakhs' },
          { id: 'p2', label: '🕺 Bachelor Party & DJ', query: 'Private pool villa with high-bass DJ and cold pyro guns for bachelor party' },
          { id: 'p3', label: '🎂 100-Guest Birthday', query: 'Rooftop cafe or banquet in Patna for 100 guests with catering and balloon decor' },
        ]);
      }
    });
  }, []);

  useEffect(() => {
    if (visible && initialQuery && initialQuery.trim()) {
      handleSendMessage(initialQuery.trim());
    }
  }, [visible]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsLoading(true);

    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const history = [...messages, userMsg].map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await chatWithSarahAI(history, text, userCity);

      if (res && res.success) {
        const assistantMsg: ChatMessage = {
          id: String(Date.now() + 1),
          role: 'assistant',
          content: res.reply || 'I would be delighted to assist in planning this celebration for you!',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          suggestedCards: res.suggestedCards || [],
          suggestedQuestions: res.suggestedQuestions || [],
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } else {
        throw new Error('Fallback required');
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: 'assistant',
          content:
            `I'm delighted to help you coordinate this celebration in ${userCity}! With happylokam, you can lock any verified banquet, royal feast buffet, or DJ with just a 20% token deposit.\n\nCould you let me know your expected guest count and approximate budget?`,
          timestamp: 'Just now',
          suggestedQuestions: [
            'AC banquet halls in Patna',
            'Per-plate catering rates',
            'Party DJ with low-fog & pyro',
          ],
        },
      ]);
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 150);
    }
  };

  const handleCardPress = (card: SarahListingCard) => {
    onClose();
    router.push({
      pathname: '/(tabs)/explore',
      params: { search: card.title },
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}
      >
        {/* Luxury Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatarWrap}>
              <Text style={styles.avatarText}>S</Text>
              <View style={styles.onlineBadge} />
            </View>
            <View>
              <View style={styles.titleRow}>
                <Text style={styles.headerTitle}>Sarah AI</Text>
                <View style={styles.conciergeBadge}>
                  <Text style={styles.conciergeBadgeText}>Concierge</Text>
                </View>
              </View>
              <Text style={styles.headerSubtitle}>Luxury Celebration Planner • happylokam</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => {
                setMessages([
                  {
                    id: 'reset',
                    role: 'assistant',
                    content: `Let's craft a fresh celebration plan in ${userCity}! What occasion are you planning?`,
                    timestamp: 'Just now',
                    suggestedQuestions: [
                      '300-Guest Wedding in Patna',
                      'Private Party DJ & Sound',
                      'Pre-Wedding 4K Cinema shoot',
                    ],
                  },
                ]);
              }}
              style={styles.actionBtn}
              activeOpacity={0.7}
            >
              <RefreshCw size={17} color="#ffffff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose} style={styles.actionBtn} activeOpacity={0.7}>
              <X size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Prompts Ribbon */}
        {quickPrompts.length > 0 && (
          <View style={styles.quickPromptsWrap}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickPromptsList}>
              <Text style={styles.quickPromptsLabel}>Ideas:</Text>
              {quickPrompts.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => handleSendMessage(p.query)}
                  style={styles.quickPromptChip}
                  activeOpacity={0.75}
                >
                  <Text style={styles.quickPromptChipText}>{p.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Message Thread */}
        <ScrollView
          ref={scrollRef}
          style={styles.thread}
          contentContainerStyle={styles.threadContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.messageRow,
                msg.role === 'user' ? styles.userRow : styles.assistantRow,
              ]}
            >
              {msg.role === 'assistant' && (
                <View style={styles.assistantAvatarSmall}>
                  <Text style={styles.assistantAvatarSmallText}>S</Text>
                </View>
              )}

              <View
                style={[
                  styles.bubble,
                  msg.role === 'user' ? styles.userBubble : styles.assistantBubble,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    msg.role === 'user' ? styles.userMessageText : styles.assistantMessageText,
                  ]}
                >
                  {msg.content}
                </Text>

                {/* Suggested Listing Cards */}
                {msg.suggestedCards && msg.suggestedCards.length > 0 && (
                  <View style={styles.cardsContainer}>
                    <Text style={styles.cardsHeaderTitle}>Verified Recommended Options:</Text>
                    {msg.suggestedCards.map((card) => (
                      <TouchableOpacity
                        key={card.id}
                        onPress={() => handleCardPress(card)}
                        style={styles.listingCard}
                        activeOpacity={0.85}
                      >
                        <Image
                          source={{ uri: card.image }}
                          style={styles.cardImage as any}
                          resizeMode="cover"
                        />
                        <View style={styles.cardInfo}>
                          <Text style={styles.cardTitle} numberOfLines={1}>
                            {card.title}
                          </Text>
                          <Text style={styles.cardSub} numberOfLines={1}>
                            {card.subtitle || card.category}
                          </Text>
                          <View style={styles.cardPriceRow}>
                            <Text style={styles.cardPrice}>
                              ₹{card.price?.toLocaleString('en-IN')}{' '}
                              <Text style={styles.cardPriceUnit}>/{card.priceUnit || 'booking'}</Text>
                            </Text>
                            <View style={styles.cardDepositBadge}>
                              <Text style={styles.cardDepositText}>20% Deposit</Text>
                            </View>
                          </View>
                        </View>
                        <View style={styles.cardArrow}>
                          <ChevronRight size={16} color="#e11d48" />
                        </View>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                {/* Follow-up question chips */}
                {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                  <View style={styles.chipsWrap}>
                    {msg.suggestedQuestions.map((q, idx) => (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => handleSendMessage(q)}
                        style={styles.suggestedChip}
                        activeOpacity={0.75}
                      >
                        <Text style={styles.suggestedChipText}>{q}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <Text
                  style={[
                    styles.timestamp,
                    msg.role === 'user' ? styles.userTimestamp : styles.assistantTimestamp,
                  ]}
                >
                  {msg.timestamp}
                </Text>
              </View>
            </View>
          ))}

          {isLoading && (
            <View style={[styles.messageRow, styles.assistantRow]}>
              <View style={styles.assistantAvatarSmall}>
                <Text style={styles.assistantAvatarSmallText}>S</Text>
              </View>
              <View style={[styles.bubble, styles.assistantBubble, styles.loadingBubble]}>
                <ActivityIndicator size="small" color="#e11d48" />
                <Text style={styles.loadingText}>Sarah AI is planning your celebration...</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Input Dock */}
        <View style={[styles.inputDock, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.inputBar}>
            <TextInput
              style={styles.textInput}
              value={input}
              onChangeText={setInput}
              placeholder="Ask Sarah (e.g. 300-guest AC banquet under 2.5L)..."
              placeholderTextColor="#94a3b8"
              multiline={false}
              returnKeyType="send"
              onSubmitEditing={() => handleSendMessage()}
            />
            <TouchableOpacity
              onPress={() => handleSendMessage()}
              disabled={!input.trim() || isLoading}
              style={[
                styles.sendBtn,
                (!input.trim() || isLoading) && styles.sendBtnDisabled,
              ]}
              activeOpacity={0.8}
            >
              <Send size={16} color="#ffffff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.disclaimerText}>
            20% Token Deposit locks any verified venue or vendor • Free date rescheduling
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#e11d48',
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  onlineBadge: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10b981',
    borderWidth: 2,
    borderColor: '#e11d48',
    position: 'absolute',
    bottom: -1,
    right: -1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  conciergeBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  conciergeBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    color: '#ffe4e6',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickPromptsWrap: {
    backgroundColor: '#fff1f2',
    borderBottomWidth: 1,
    borderBottomColor: '#fecdd3',
    paddingVertical: 8,
  },
  quickPromptsList: {
    paddingHorizontal: 14,
    alignItems: 'center',
    gap: 8,
  },
  quickPromptsLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#9f1239',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginRight: 4,
  },
  quickPromptChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#fecdd3',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  quickPromptChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#881337',
  },
  thread: {
    flex: 1,
  },
  threadContent: {
    padding: 14,
    gap: 12,
  },
  messageRow: {
    flexDirection: 'row',
    marginVertical: 4,
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  assistantRow: {
    justifyContent: 'flex-start',
    gap: 8,
  },
  assistantAvatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  assistantAvatarSmallText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
  bubble: {
    maxWidth: width * 0.78,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: '#e11d48',
    borderTopRightRadius: 4,
    shadowColor: '#e11d48',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  assistantBubble: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  messageText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#ffffff',
    fontWeight: '500',
  },
  assistantMessageText: {
    color: '#1e293b',
    fontWeight: '400',
  },
  timestamp: {
    fontSize: 9.5,
    marginTop: 6,
    alignSelf: 'flex-end',
  },
  userTimestamp: {
    color: '#fecdd3',
  },
  assistantTimestamp: {
    color: '#94a3b8',
  },
  cardsContainer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    gap: 8,
  },
  cardsHeaderTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  listingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    padding: 8,
    gap: 10,
  },
  cardImage: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
  },
  cardInfo: {
    flex: 1,
    minWidth: 0,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0f172a',
  },
  cardSub: {
    fontSize: 10.5,
    color: '#64748b',
    marginTop: 1,
  },
  cardPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  cardPrice: {
    fontSize: 12,
    fontWeight: '900',
    color: '#e11d48',
  },
  cardPriceUnit: {
    fontSize: 9.5,
    fontWeight: '400',
    color: '#94a3b8',
  },
  cardDepositBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  cardDepositText: {
    color: '#047857',
    fontSize: 9,
    fontWeight: '800',
  },
  cardArrow: {
    paddingRight: 4,
  },
  chipsWrap: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  suggestedChip: {
    backgroundColor: '#f1f5f9',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 12,
  },
  suggestedChipText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '600',
  },
  loadingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  inputDock: {
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 8 : 4,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  textInput: {
    flex: 1,
    fontSize: 13,
    color: '#0f172a',
    paddingVertical: 6,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e11d48',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendBtnDisabled: {
    backgroundColor: '#cbd5e1',
  },
  disclaimerText: {
    fontSize: 10,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 6,
    fontWeight: '500',
  },
});

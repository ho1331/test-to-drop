import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Button } from '../../shared/components/Button';
import { Input } from '../../shared/components/Input';
import { AppText } from '../../shared/components/AppText';
import { useAppTheme } from '../../shared/theme/useAppTheme';
import { parseBookLink } from './booksApi';
import { BookCover } from './BookCover';
import { BOOK_COVER_MODAL_HEIGHT, BOOK_COVER_MODAL_WIDTH } from './coverSizes';
import { validateAddBookForm, validateBookUrl } from './addBookValidation';
import { BookInput } from './types';

type Mode = 'link' | 'manual';

type Props = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: BookInput) => Promise<void>;
};

export function AddBookModal({ visible, onClose, onSubmit }: Props) {
  const { colors, spacing, radii } = useAppTheme();
  const [mode, setMode] = useState<Mode>('link');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [description, setDescription] = useState<string | null>(null);
  const [sourceLink, setSourceLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) resetForm();
  }, [visible]);

  function resetForm() {
    setMode('link');
    setUrl('');
    setTitle('');
    setAuthor('');
    setImageUrl(null);
    setDescription(null);
    setSourceLink(null);
    setError(null);
    setWarning(null);
    setParsing(false);
    setSaving(false);
  }

  async function parseLink() {
    const urlResult = validateBookUrl(url);
    if (!urlResult.valid) {
      setError(urlResult.error);
      return;
    }
    setParsing(true);
    setError(null);
    setWarning(null);
    try {
      const metadata = await parseBookLink(urlResult.value);
      setTitle(metadata.title ?? '');
      setAuthor(metadata.author ?? '');
      setImageUrl(metadata.image_url);
      setDescription(metadata.description);
      setSourceLink(metadata.source_link);
      if (metadata.warning) {
        setWarning(metadata.warning);
      } else if (!metadata.title && !metadata.author) {
        setError('Could not detect title or author. Fill them in manually.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not parse this link');
    } finally {
      setParsing(false);
    }
  }

  async function pickImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Photo library access is required to choose a cover image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [5, 7],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setImageUrl(result.assets[0].uri);
      setError(null);
    }
  }

  async function save() {
    const validation = validateAddBookForm({ title, author });
    if (!validation.valid) {
      setError(Object.values(validation.errors)[0] ?? 'Invalid form');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: validation.values.title,
        author: validation.values.author,
        imageUrl,
        description,
        sourceLink: mode === 'link' ? (sourceLink ?? (url.trim() || null)) : null,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add book');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radii.xl }]}>
          <View style={[styles.handle, { backgroundColor: colors.border }]} />
          <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }} keyboardShouldPersistTaps="handled">
            <AppText variant="title">Add book</AppText>
            <AppText variant="subtitle">Paste a link to auto-fill details, or add everything manually.</AppText>

            <View style={[styles.modeSwitch, { backgroundColor: colors.background, borderColor: colors.border, borderRadius: radii.md }]}>
              {(['link', 'manual'] as const).map((option) => {
                const active = mode === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => {
                      setMode(option);
                      setError(null);
                      setWarning(null);
                    }}
                    style={[styles.modeOption, active ? { backgroundColor: colors.accent } : null, { borderRadius: radii.sm }]}
                  >
                    <AppText variant="label" style={{ color: active ? colors.onAccent : colors.muted }}>
                      {option === 'link' ? 'From link' : 'Manual'}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            {mode === 'link' ? (
              <View style={{ gap: spacing.md }}>
                <Input
                  label="Book link"
                  autoCapitalize="none"
                  keyboardType="url"
                  placeholder="https://..."
                  value={url}
                  onChangeText={setUrl}
                />
                <Button label={parsing ? 'Parsing...' : 'Parse link'} variant="secondary" onPress={parseLink} loading={parsing} />
              </View>
            ) : (
              <View style={{ gap: spacing.md, alignItems: 'center' }}>
                <BookCover title={title || 'Book'} imageUrl={imageUrl} width={BOOK_COVER_MODAL_WIDTH} height={BOOK_COVER_MODAL_HEIGHT} />
                <Button label="Choose cover image" variant="secondary" onPress={pickImage} />
              </View>
            )}

            <View style={{ gap: spacing.md }}>
              {mode === 'link' ? (
                <View style={{ alignItems: 'center' }}>
                  <BookCover title={title || 'Book'} imageUrl={imageUrl} width={BOOK_COVER_MODAL_WIDTH} height={BOOK_COVER_MODAL_HEIGHT} />
                </View>
              ) : null}
              <Input label="Title" value={title} onChangeText={setTitle} placeholder="Book title" />
              <Input label="Author" value={author} onChangeText={setAuthor} placeholder="Author name" />
            </View>

            {warning ? <AppText variant="caption" color={colors.accent}>{warning}</AppText> : null}
            {error ? <AppText variant="caption" color={colors.error}>{error}</AppText> : null}

            <View style={styles.actions}>
              <Button label="Cancel" variant="ghost" onPress={onClose} style={{ flex: 1 }} />
              <Button label="Add to plan" onPress={save} loading={saving} style={{ flex: 1 }} />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(33, 29, 26, 0.45)',
  },
  sheet: {
    borderWidth: 1,
    maxHeight: '92%',
  },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 4,
    borderRadius: 999,
    marginTop: 10,
  },
  modeSwitch: {
    flexDirection: 'row',
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  modeOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
  },
});

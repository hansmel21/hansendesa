import React, { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import Button from '../components/Button';
import Card from '../components/Card';
import type { NewCoachProfileInput } from '../state/careerStore';

interface NewCoachScreenProps {
  initialValues?: Partial<NewCoachProfileInput>;
  onBack: () => void;
  onNext: (profile: NewCoachProfileInput) => void;
}

export default function NewCoachScreen({ initialValues, onBack, onNext }: NewCoachScreenProps) {
  const [firstName, setFirstName] = useState(initialValues?.firstName ?? '');
  const [lastName, setLastName] = useState(initialValues?.lastName ?? '');
  const [age, setAge] = useState(initialValues?.age != null ? String(initialValues.age) : '');
  const [nationality, setNationality] = useState(initialValues?.nationality ?? '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const helperText = useMemo(
    () => 'All new coaches start as beginners. Hidden ratings exist already, but they are not shown in this step.',
    [],
  );

  function submit() {
    const parsedAge = Number(age);
    if (!firstName.trim() || !lastName.trim() || !nationality.trim()) {
      setErrorMessage('First name, last name, age, and nationality are required.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 20 || parsedAge > 80) {
      setErrorMessage('Coach age must be between 20 and 80.');
      return;
    }
    setErrorMessage(null);
    onNext({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      age: Math.round(parsedAge),
      nationality: nationality.trim(),
    });
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.shell} showsVerticalScrollIndicator={false}>
        <Card title="New Coach" subtitle="Create the coach profile that will anchor the native career flow.">
          <View style={styles.field}>
            <Text style={styles.label}>First Name</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={setFirstName}
              placeholder="Enter first name"
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={styles.input}
              value={firstName}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Last Name</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={setLastName}
              placeholder="Enter last name"
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={styles.input}
              value={lastName}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Age</Text>
            <TextInput
              keyboardType="number-pad"
              onChangeText={setAge}
              placeholder="20 to 80"
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={styles.input}
              value={age}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Nationality</Text>
            <TextInput
              autoCapitalize="words"
              onChangeText={setNationality}
              placeholder="Enter nationality"
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={styles.input}
              value={nationality}
            />
          </View>

          <Text style={styles.helper}>{helperText}</Text>
          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <Button label="Continue To Preferences" onPress={submit} />
          <Button label="Back" onPress={onBack} variant="secondary" />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#07090F',
  },
  shell: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    flexGrow: 1,
  },
  field: {
    gap: 8,
  },
  label: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: '#141B27',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    color: '#FFFFFF',
    fontSize: 15,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  helper: {
    color: 'rgba(255,255,255,0.56)',
    fontSize: 12,
    lineHeight: 18,
  },
  error: {
    color: '#FCA5A5',
    fontSize: 12,
    fontWeight: '700',
    lineHeight: 18,
  },
});

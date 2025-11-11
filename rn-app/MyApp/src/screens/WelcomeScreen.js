import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';

const WelcomeScreen = ({ navigation }) => {
  const handleUserTypeSelection = (userType) => {
    navigation.navigate('Auth', { userType });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Welcome</Text>
        <Text style={styles.subtitle}>Choose your role to continue</Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.buyerButton]}
            onPress={() => handleUserTypeSelection('Buyer')}
          >
            <Text style={styles.buttonText}>Buyer</Text>
            <Text style={styles.buttonSubtext}>I want to purchase services</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.providerButton]}
            onPress={() => handleUserTypeSelection('Provider')}
          >
            <Text style={styles.buttonText}>Provider</Text>
            <Text style={styles.buttonSubtext}>I want to offer services</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 50,
    textAlign: 'center',
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 400,
  },
  button: {
    backgroundColor: '#fff',
    padding: 24,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  buyerButton: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  providerButton: {
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  buttonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  buttonSubtext: {
    fontSize: 14,
    color: '#666',
  },
});

export default WelcomeScreen;


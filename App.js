import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal, FlatList, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { createStackNavigator } from '@react-navigation/stack';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// Home Screen
function HomeScreen({ navigation, route }) {
  const [todayExpenses, setTodayExpenses] = useState([]);
  const [todayRents, setTodayRents] = useState([]);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showRentModal, setShowRentModal] = useState(false);
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseType, setExpenseType] = useState('expense');
  const [rentAmount, setRentAmount] = useState('');
  const [rentPersonName, setRentPersonName] = useState('');
  const [rentType, setRentType] = useState('given');
  const [editingId, setEditingId] = useState(null);
  const [editingRentId, setEditingRentId] = useState(null);
  
  // Get today's date
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    loadTodayData();
    const unsubscribe = navigation.addListener('focus', () => {
      loadTodayData();
    });
    return unsubscribe;
  }, [navigation]);

  const loadTodayData = async () => {
    try {
      // Load today's expenses
      const storedExpenses = await AsyncStorage.getItem('expenses');
      if (storedExpenses) {
        const allExpenses = JSON.parse(storedExpenses);
        const todaysExp = allExpenses.filter(exp => exp.date === today);
        setTodayExpenses(todaysExp);
      }

      // Load today's rents
      const storedRents = await AsyncStorage.getItem('rents');
      if (storedRents) {
        const allRents = JSON.parse(storedRents);
        const todaysRent = allRents.filter(rent => rent.date === today);
        setTodayRents(todaysRent);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const deleteExpense = async (id) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const stored = await AsyncStorage.getItem('expenses');
              const expenses = stored ? JSON.parse(stored) : [];
              const updatedExpenses = expenses.filter(item => item.id !== id);
              await AsyncStorage.setItem('expenses', JSON.stringify(updatedExpenses));
              loadTodayData();
              await updateMonthlyStats();
            } catch (error) {
              console.error('Error deleting expense:', error);
            }
          }
        }
      ]
    );
  };

  const deleteRent = async (id) => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this rent transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const stored = await AsyncStorage.getItem('rents');
              const rents = stored ? JSON.parse(stored) : [];
              const updatedRents = rents.filter(item => item.id !== id);
              await AsyncStorage.setItem('rents', JSON.stringify(updatedRents));
              loadTodayData();
              await updateMonthlyStats();
            } catch (error) {
              console.error('Error deleting rent:', error);
            }
          }
        }
      ]
    );
  };

  const saveExpense = async () => {
    if (!expenseAmount || !expenseDesc) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const expense = {
      id: editingId || Date.now().toString(),
      amount: parseFloat(expenseAmount),
      description: expenseDesc,
      type: expenseType,
      date: today,
    };

    try {
      const stored = await AsyncStorage.getItem('expenses');
      const expenses = stored ? JSON.parse(stored) : [];
      
      if (editingId) {
        const index = expenses.findIndex(item => item.id === editingId);
        if (index !== -1) {
          expenses[index] = expense;
        }
        setEditingId(null);
      } else {
        expenses.push(expense);
      }
      
      await AsyncStorage.setItem('expenses', JSON.stringify(expenses));
      
      setExpenseAmount('');
      setExpenseDesc('');
      setExpenseType('expense');
      setShowExpenseModal(false);
      loadTodayData();
      
      // Update monthly stats
      await updateMonthlyStats();
    } catch (error) {
      console.error('Error saving expense:', error);
    }
  };

  const saveRent = async () => {
    if (!rentAmount || !rentPersonName) {
      Alert.alert('Error', 'Please fill all fields');
      return;
    }

    const rent = {
      id: editingRentId || Date.now().toString(),
      amount: parseFloat(rentAmount),
      personName: rentPersonName,
      type: rentType,
      date: today,
    };

    try {
      const stored = await AsyncStorage.getItem('rents');
      const rents = stored ? JSON.parse(stored) : [];
      
      if (editingRentId) {
        const index = rents.findIndex(item => item.id === editingRentId);
        if (index !== -1) {
          rents[index] = rent;
        }
        setEditingRentId(null);
      } else {
        rents.push(rent);
      }
      
      await AsyncStorage.setItem('rents', JSON.stringify(rents));
      
      setRentAmount('');
      setRentPersonName('');
      setRentType('given');
      setShowRentModal(false);
      loadTodayData();
      
      // Update monthly stats
      await updateMonthlyStats();
    } catch (error) {
      console.error('Error saving rent:', error);
    }
  };

  const updateMonthlyStats = async () => {
    const currentMonth = today.substring(0, 7);
    try {
      // Get all expenses
      const storedExpenses = await AsyncStorage.getItem('expenses');
      const expenses = storedExpenses ? JSON.parse(storedExpenses) : [];
      const monthlyExpenses = expenses.filter(exp => exp.date.startsWith(currentMonth));
      
      // Get all rents
      const storedRents = await AsyncStorage.getItem('rents');
      const rents = storedRents ? JSON.parse(storedRents) : [];
      const monthlyRents = rents.filter(rent => rent.date.startsWith(currentMonth));
      
      const totalExpense = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const totalRentGiven = monthlyRents.filter(r => r.type === 'given').reduce((sum, r) => sum + r.amount, 0);
      const totalRentReceived = monthlyRents.filter(r => r.type === 'received').reduce((sum, r) => sum + r.amount, 0);
      
      const monthlyStats = {
        month: currentMonth,
        totalExpense,
        totalRentGiven,
        totalRentReceived,
        balance: totalRentReceived - (totalExpense + totalRentGiven),
      };
      
      await AsyncStorage.setItem('monthlyStats', JSON.stringify(monthlyStats));
    } catch (error) {
      console.error('Error updating monthly stats:', error);
    }
  };

  const totalExpense = todayExpenses.reduce((sum, exp) => sum + exp.amount, 0);
  const totalRentGiven = todayRents.filter(r => r.type === 'given').reduce((sum, r) => sum + r.amount, 0);
  const totalRentReceived = todayRents.filter(r => r.type === 'received').reduce((sum, r) => sum + r.amount, 0);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>SpendWise</Text>
          <Text style={styles.headerSubtitle}>Track your expenses wisely</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Today's Summary</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Expenses</Text>
              <Text style={[styles.summaryValue, styles.expenseText]}>-₹{totalExpense}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Rent Given</Text>
              <Text style={[styles.summaryValue, styles.expenseText]}>-₹{totalRentGiven}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Rent Received</Text>
              <Text style={[styles.summaryValue, styles.incomeText]}>+₹{totalRentReceived}</Text>
            </View>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Net Balance</Text>
            <Text style={[styles.totalValue, totalRentReceived - (totalExpense + totalRentGiven) >= 0 ? styles.incomeText : styles.expenseText]}>
              ₹{totalRentReceived - (totalExpense + totalRentGiven)}
            </Text>
          </View>
        </View>

        <TouchableOpacity style={styles.addButton} onPress={() => {
          setEditingId(null);
          setExpenseAmount('');
          setExpenseDesc('');
          setExpenseType('expense');
          setShowExpenseModal(true);
        }}>
          <Ionicons name="add-circle" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Add Expense/Income</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.addButton, styles.rentButton]} onPress={() => {
          setEditingRentId(null);
          setRentAmount('');
          setRentPersonName('');
          setRentType('given');
          setShowRentModal(true);
        }}>
          <Ionicons name="people" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Add Rent Transaction</Text>
        </TouchableOpacity>

        <Modal visible={showExpenseModal} animationType="slide" transparent={true}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{editingId ? 'Edit' : 'Add'} Expense/Income</Text>
              
              <View style={styles.typeSelector}>
                <TouchableOpacity 
                  style={[styles.typeButton, expenseType === 'expense' && styles.activeType]}
                  onPress={() => setExpenseType('expense')}>
                  <Text style={styles.typeButtonText}>Expense</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.typeButton, expenseType === 'income' && styles.activeType]}
                  onPress={() => setExpenseType('income')}>
                  <Text style={styles.typeButtonText}>Income</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder="Amount (₹)"
                keyboardType="numeric"
                value={expenseAmount}
                onChangeText={setExpenseAmount}
              />
              <TextInput
                style={styles.input}
                placeholder="Description"
                value={expenseDesc}
                onChangeText={setExpenseDesc}
              />
              
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => {
                  setShowExpenseModal(false);
                  setEditingId(null);
                }}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={saveExpense}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal visible={showRentModal} animationType="slide" transparent={true}>
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>{editingRentId ? 'Edit' : 'Add'} Rent Transaction</Text>
              
              <View style={styles.typeSelector}>
                <TouchableOpacity 
                  style={[styles.typeButton, rentType === 'given' && styles.activeType]}
                  onPress={() => setRentType('given')}>
                  <Text style={styles.typeButtonText}>Rent Given</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.typeButton, rentType === 'received' && styles.activeType]}
                  onPress={() => setRentType('received')}>
                  <Text style={styles.typeButtonText}>Rent Received</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                style={styles.input}
                placeholder="Amount (₹)"
                keyboardType="numeric"
                value={rentAmount}
                onChangeText={setRentAmount}
              />
              <TextInput
                style={styles.input}
                placeholder="Person Name"
                value={rentPersonName}
                onChangeText={setRentPersonName}
              />
              
              <View style={styles.modalButtons}>
                <TouchableOpacity style={styles.cancelButton} onPress={() => {
                  setShowRentModal(false);
                  setEditingRentId(null);
                }}>
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.saveButton} onPress={saveRent}>
                  <Text style={styles.saveButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <View style={styles.recentSection}>
          <Text style={styles.sectionTitle}>Today's Activities</Text>
          {todayExpenses.map(item => (
            <View key={item.id} style={styles.activityItem}>
              <Ionicons
                name={item.type === 'expense' ? 'arrow-down' : 'arrow-up'}
                size={20}
                color={item.type === 'expense' ? '#FF6B6B' : '#4ECDC4'}
              />
              <Text style={styles.activityDesc}>
                {item.description}
              </Text>
              <Text
                style={[
                  styles.activityAmount,
                  item.type === 'expense'
                    ? styles.expenseText
                    : styles.incomeText,
                ]}>
                {item.type === 'expense' ? '-' : '+'}₹{item.amount}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setEditingId(item.id);
                  setExpenseAmount(item.amount.toString());
                  setExpenseDesc(item.description);
                  setExpenseType(item.type);
                  setShowExpenseModal(true);
                }}
                style={styles.actionButton}>
                <Ionicons name="create" size={22} color="#4A90E2" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => deleteExpense(item.id)}
                style={styles.actionButton}>
                <Ionicons name="trash" size={22} color="#FF6B6B" />
              </TouchableOpacity>
            </View>
          ))}
          {todayRents.map(item => (
            <View key={item.id} style={styles.activityItem}>
              <Ionicons
                name="cash"
                size={20}
                color="#FFB347"
              />
              <Text style={styles.activityDesc}>
                Rent {item.type === 'given' ? 'to' : 'from'} {item.personName}
              </Text>
              <Text
                style={[
                  styles.activityAmount,
                  item.type === 'given'
                    ? styles.expenseText
                    : styles.incomeText,
                ]}>
                {item.type === 'given' ? '-' : '+'}₹{item.amount}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setEditingRentId(item.id);
                  setRentAmount(item.amount.toString());
                  setRentPersonName(item.personName);
                  setRentType(item.type);
                  setShowRentModal(true);
                }}
                style={styles.actionButton}>
                <Ionicons name="create" size={22} color="#4A90E2" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => deleteRent(item.id)}
                style={styles.actionButton}>
                <Ionicons name="trash" size={22} color="#FF6B6B" />
              </TouchableOpacity>
            </View>
          ))}
          {todayExpenses.length === 0 && todayRents.length === 0 && (
            <Text style={styles.noActivity}>No activities today. Add your first expense!</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Calendar Screen
function CalendarScreen() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [expenses, setExpenses] = useState([]);
  const [rents, setRents] = useState([]);
  const [monthlyTotal, setMonthlyTotal] = useState({ expenses: 0, rentGiven: 0, rentReceived: 0 });
  const today = new Date(); // Get current date

  useEffect(() => {
    loadDataForMonth();
  }, [selectedDate]);

  const loadDataForMonth = async () => {
    const yearMonth = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}`;
    try {
      const storedExpenses = await AsyncStorage.getItem('expenses');
      const allExpenses = storedExpenses ? JSON.parse(storedExpenses) : [];
      const monthlyExpenses = allExpenses.filter(exp => exp.date.startsWith(yearMonth));
      setExpenses(monthlyExpenses);

      const storedRents = await AsyncStorage.getItem('rents');
      const allRents = storedRents ? JSON.parse(storedRents) : [];
      const monthlyRents = allRents.filter(rent => rent.date.startsWith(yearMonth));
      setRents(monthlyRents);

      const totalExpenses = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const totalRentGiven = monthlyRents.filter(r => r.type === 'given').reduce((sum, r) => sum + r.amount, 0);
      const totalRentReceived = monthlyRents.filter(r => r.type === 'received').reduce((sum, r) => sum + r.amount, 0);

      setMonthlyTotal({
        expenses: totalExpenses,
        rentGiven: totalRentGiven,
        rentReceived: totalRentReceived,
      });
    } catch (error) {
      console.error('Error loading monthly data:', error);
    }
  };

  const getExpensesForDate = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    const dayExpenses = expenses.filter(exp => exp.date === dateStr);
    const dayRents = rents.filter(rent => rent.date === dateStr);
    return { expenses: dayExpenses, rents: dayRents };
  };

  const generateCalendarDays = () => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const changeMonth = (increment) => {
    setSelectedDate(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + increment, 1));
  };

  const [selectedDayData, setSelectedDayData] = useState(null);

  const onDayPress = (date) => {
    if (date) {
      const data = getExpensesForDate(date);
      setSelectedDayData({ date, ...data });
    }
  };

  // Check if a date is today
  const isToday = (date) => {
    return date && 
      date.getDate() === today.getDate() && 
      date.getMonth() === today.getMonth() && 
      date.getFullYear() === today.getFullYear();
  };

  // Check if current view shows current month
  const isCurrentMonth = () => {
    return selectedDate.getMonth() === today.getMonth() && 
           selectedDate.getFullYear() === today.getFullYear();
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.monthHeader}>
          <TouchableOpacity onPress={() => changeMonth(-1)}>
            <Ionicons name="chevron-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {selectedDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </Text>
          <TouchableOpacity onPress={() => changeMonth(1)}>
            <Ionicons name="chevron-forward" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        {/* Button to go to current month */}
        {!isCurrentMonth() && (
          <TouchableOpacity 
            style={styles.goToTodayButton}
            onPress={() => setSelectedDate(new Date())}>
            <Ionicons name="today" size={20} color="#4A90E2" />
            <Text style={styles.goToTodayText}>Go to Today</Text>
          </TouchableOpacity>
        )}

        <View style={styles.monthlyStats}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Total Expenses</Text>
            <Text style={[styles.statValue, styles.expenseText]}>₹{monthlyTotal.expenses}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Rent Given</Text>
            <Text style={[styles.statValue, styles.expenseText]}>₹{monthlyTotal.rentGiven}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>Rent Received</Text>
            <Text style={[styles.statValue, styles.incomeText]}>₹{monthlyTotal.rentReceived}</Text>
          </View>
        </View>

        <View style={styles.calendar}>
          <View style={styles.weekDays}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <Text key={day} style={styles.weekDay}>{day}</Text>
            ))}
          </View>
          <View style={styles.calendarDays}>
            {generateCalendarDays().map((date, index) => {
              if (!date) {
                return <View key={index} style={styles.calendarDay} />;
              }
              const data = getExpensesForDate(date);
              const hasActivity = data.expenses.length > 0 || data.rents.length > 0;
              const currentDate = isToday(date);
              
              return (
                <TouchableOpacity 
                  key={index} 
                  style={[
                    styles.calendarDay,
                    currentDate && styles.currentDateCell
                  ]}
                  onPress={() => onDayPress(date)}>
                  <Text style={[
                    styles.dayNumber,
                    currentDate && styles.currentDateText
                  ]}>
                    {date.getDate()}
                  </Text>
                  {hasActivity && !currentDate && <View style={styles.activityDot} />}
                  {hasActivity && currentDate && <View style={styles.activityDotWhite} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {selectedDayData && (
          <View style={styles.dayDetails}>
            <Text style={styles.sectionTitle}>
              {selectedDayData.date.toDateString()}
              {isToday(selectedDayData.date) && <Text style={styles.todayBadge}> (Today)</Text>}
            </Text>
            {selectedDayData.expenses.map(exp => (
              <View key={exp.id} style={styles.activityItem}>
                <Ionicons name="arrow-down" size={20} color="#FF6B6B" />
                <Text style={styles.activityDesc}>{exp.description}</Text>
                <Text style={[styles.activityAmount, styles.expenseText]}>-₹{exp.amount}</Text>
              </View>
            ))}
            {selectedDayData.rents.map(rent => (
              <View key={rent.id} style={styles.activityItem}>
                <Ionicons name="cash" size={20} color="#FFB347" />
                <Text style={styles.activityDesc}>Rent {rent.type === 'given' ? 'to' : 'from'} {rent.personName}</Text>
                <Text style={[styles.activityAmount, rent.type === 'given' ? styles.expenseText : styles.incomeText]}>
                  {rent.type === 'given' ? '-' : '+'}₹{rent.amount}
                </Text>
              </View>
            ))}
            {selectedDayData.expenses.length === 0 && selectedDayData.rents.length === 0 && (
              <Text style={styles.noActivity}>No activities on this day</Text>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// Reports Screen
function ReportsScreen() {
  const [expenses, setExpenses] = useState([]);
  const [rents, setRents] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date());

  useEffect(() => {
    loadReports();
  }, [selectedMonth]);

  const loadReports = async () => {
    const yearMonth = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}`;
    try {
      const storedExpenses = await AsyncStorage.getItem('expenses');
      const allExpenses = storedExpenses ? JSON.parse(storedExpenses) : [];
      setExpenses(allExpenses.filter(exp => exp.date.startsWith(yearMonth)));

      const storedRents = await AsyncStorage.getItem('rents');
      const allRents = storedRents ? JSON.parse(storedRents) : [];
      setRents(allRents.filter(rent => rent.date.startsWith(yearMonth)));
    } catch (error) {
      console.error('Error loading reports:', error);
    }
  };

  const totalExpense = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const rentGiven = rents.filter(r => r.type === 'given').reduce((sum, r) => sum + r.amount, 0);
  const rentReceived = rents.filter(r => r.type === 'received').reduce((sum, r) => sum + r.amount, 0);
  const balance = rentReceived - (totalExpense + rentGiven);

  const uniquePeople = [...new Set(rents.map(r => r.personName))];
  
  const getPersonTotal = (personName, type) => {
    return rents.filter(r => r.personName === personName && r.type === type)
      .reduce((sum, r) => sum + r.amount, 0);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.reportHeader}>
          <TouchableOpacity onPress={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() - 1, 1))}>
            <Ionicons name="chevron-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.reportMonth}>
            {selectedMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </Text>
          <TouchableOpacity onPress={() => setSelectedMonth(new Date(selectedMonth.getFullYear(), selectedMonth.getMonth() + 1, 1))}>
            <Ionicons name="chevron-forward" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Monthly Summary</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Total Expenses</Text>
              <Text style={[styles.summaryValue, styles.expenseText]}>₹{totalExpense}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Rent Given</Text>
              <Text style={[styles.summaryValue, styles.expenseText]}>₹{rentGiven}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Rent Received</Text>
              <Text style={[styles.summaryValue, styles.incomeText]}>₹{rentReceived}</Text>
            </View>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Monthly Balance</Text>
            <Text style={[styles.totalValue, balance >= 0 ? styles.incomeText : styles.expenseText]}>
              ₹{balance}
            </Text>
          </View>
        </View>

        {uniquePeople.length > 0 && (
          <View style={styles.peopleSection}>
            <Text style={styles.sectionTitle}>Rent Transactions by Person</Text>
            {uniquePeople.map(person => (
              <View key={person} style={styles.personCard}>
                <Text style={styles.personName}>{person}</Text>
                <View style={styles.personTransactions}>
                  {getPersonTotal(person, 'given') > 0 && (
                    <Text style={styles.expenseText}>Given: ₹{getPersonTotal(person, 'given')}</Text>
                  )}
                  {getPersonTotal(person, 'received') > 0 && (
                    <Text style={styles.incomeText}>Received: ₹{getPersonTotal(person, 'received')}</Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.activitiesList}>
          <Text style={styles.sectionTitle}>All Activities</Text>
          {[...expenses, ...rents].sort((a, b) => new Date(b.date) - new Date(a.date)).map(item => (
            <View key={item.id} style={styles.activityItem}>
              <View>
                <Text style={styles.activityDesc}>{item.description || `Rent ${item.type === 'given' ? 'to' : 'from'} ${item.personName}`}</Text>
                <Text style={styles.activityDate}>{item.date}</Text>
              </View>
              <Text style={[styles.activityAmount, item.type === 'expense' || item.type === 'given' ? styles.expenseText : styles.incomeText]}>
                {item.type === 'expense' || item.type === 'given' ? '-' : '+'}₹{item.amount}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Settings Screen
function SettingsScreen() {
  const [notificationTime, setNotificationTime] = useState('20:00');
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedTime = await AsyncStorage.getItem('notificationTime');
      if (savedTime) setNotificationTime(savedTime);
      
      const savedEnabled = await AsyncStorage.getItem('notificationsEnabled');
      if (savedEnabled !== null) setIsNotificationsEnabled(JSON.parse(savedEnabled));
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      await AsyncStorage.setItem('notificationTime', notificationTime);
      await AsyncStorage.setItem('notificationsEnabled', JSON.stringify(isNotificationsEnabled));
      
      if (isNotificationsEnabled) {
        await scheduleNotification();
      } else {
        await Notifications.cancelAllScheduledNotificationsAsync();
      }
      
      Alert.alert('Success', 'Settings saved successfully');
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const scheduleNotification = async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();

    const [hours, minutes] = notificationTime.split(':');

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "💰 Don't forget to track your expenses!",
        body: "Open Spender and add your today's expenses and income",
        data: { screen: 'Home' },
      },
      trigger: {
        hour: parseInt(hours),
        minute: parseInt(minutes),
        repeats: true,
      },
    });
  };

  const testNotification = async () => {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Test Notification",
        body: "This is a test notification from Spender",
      },
      trigger: null,
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          
          <View style={styles.settingItem}>
            <Text style={styles.settingLabel}>Enable Notifications</Text>
            <TouchableOpacity 
              style={[styles.toggle, isNotificationsEnabled && styles.toggleActive]}
              onPress={() => setIsNotificationsEnabled(!isNotificationsEnabled)}>
              <View style={[styles.toggleKnob, isNotificationsEnabled && styles.toggleKnobActive]} />
            </TouchableOpacity>
          </View>
          
          {isNotificationsEnabled && (
            <>
              <View style={styles.settingItem}>
                <Text style={styles.settingLabel}>Notification Time</Text>
                <TextInput
                  style={styles.timeInput}
                  value={notificationTime}
                  onChangeText={setNotificationTime}
                  placeholder="HH:MM (24-hour format)"
                />
              </View>
              <TouchableOpacity style={styles.testButton} onPress={testNotification}>
                <Text style={styles.testButtonText}>Test Notification</Text>
              </TouchableOpacity>
            </>
          )}
          
          <TouchableOpacity style={styles.saveSettingsButton} onPress={saveSettings}>
            <Text style={styles.saveSettingsText}>Save Settings</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.aboutText}>
            Spender helps you track your daily expenses, manage rent transactions, and maintain financial discipline. 
            Set daily reminders to never miss recording your expenses.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Main App Component
export default function App() {
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    requestPermissions();
    setAppReady(true);
  }, []);

  const requestPermissions = async () => {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission required', 'Please enable notifications to get daily reminders');
    }
  };

  if (!appReady) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              let iconName;
              if (route.name === 'Home') iconName = 'home';
              else if (route.name === 'Calendar') iconName = 'calendar';
              else if (route.name === 'Reports') iconName = 'bar-chart';
              else if (route.name === 'Settings') iconName = 'settings';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: '#4A90E2',
            tabBarInactiveTintColor: 'gray',
            headerShown: false,
          })}>
          <Tab.Screen name="Home" component={HomeScreen} />
          <Tab.Screen name="Calendar" component={CalendarScreen} />
          <Tab.Screen name="Reports" component={ReportsScreen} />
          <Tab.Screen name="Settings" component={SettingsScreen} />
        </Tab.Navigator>
      </NavigationContainer>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    backgroundColor: '#4A90E2',
    padding: 20,
    paddingTop: 40,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    marginTop: 5,
    opacity: 0.9,
  },
  summaryCard: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  expenseText: {
    color: '#FF6B6B',
  },
  incomeText: {
    color: '#4ECDC4',
  },
  addButton: {
    backgroundColor: '#4A90E2',
    margin: 15,
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rentButton: {
    backgroundColor: '#FFB347',
    marginTop: 0,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 20,
    width: '90%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  typeButton: {
    flex: 1,
    padding: 10,
    backgroundColor: '#E0E0E0',
    alignItems: 'center',
    borderRadius: 5,
    marginHorizontal: 5,
  },
  activeType: {
    backgroundColor: '#4A90E2',
  },
  typeButtonText: {
    color: '#333',
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    padding: 10,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginRight: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#333',
    fontWeight: 'bold',
  },
  saveButton: {
    flex: 1,
    padding: 10,
    backgroundColor: '#4A90E2',
    borderRadius: 5,
    marginLeft: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  recentSection: {
    margin: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    elevation: 2,
  },
  activityDesc: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#333',
  },
  activityAmount: {
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 10,
  },
  actionButton: {
    marginLeft: 8,
    padding: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
  },
  activityDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  monthlyStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    marginHorizontal: 5,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
    elevation: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  calendar: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 10,
  },
  weekDays: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  weekDay: {
    flex: 1,
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#666',
  },
  calendarDays: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  dayNumber: {
    fontSize: 14,
    color: '#333',
  },
  activityDot: {
    position: 'absolute',
    bottom: 5,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#4A90E2',
  },
  activityDotWhite: {
    position: 'absolute',
    bottom: 5,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
  },
  dayDetails: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 10,
  },
  noActivity: {
    textAlign: 'center',
    color: '#999',
    padding: 20,
    fontSize: 14,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  reportMonth: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  peopleSection: {
    margin: 15,
  },
  personCard: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    elevation: 2,
  },
  personName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  personTransactions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  activitiesList: {
    margin: 15,
  },
  settingsSection: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 20,
    borderRadius: 10,
    elevation: 2,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333',
  },
  toggle: {
    width: 50,
    height: 26,
    backgroundColor: '#E0E0E0',
    borderRadius: 13,
    padding: 2,
  },
  toggleActive: {
    backgroundColor: '#4A90E2',
  },
  toggleKnob: {
    width: 22,
    height: 22,
    backgroundColor: '#fff',
    borderRadius: 11,
  },
  toggleKnobActive: {
    transform: [{ translateX: 24 }],
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 5,
    padding: 10,
    width: 120,
    textAlign: 'center',
  },
  testButton: {
    backgroundColor: '#4A90E2',
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 10,
  },
  testButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  saveSettingsButton: {
    backgroundColor: '#4ECDC4',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
    marginTop: 20,
  },
  saveSettingsText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  aboutText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  goToTodayButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E8F0FE',
    marginHorizontal: 15,
    marginBottom: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4A90E2',
  },
  goToTodayText: {
    color: '#4A90E2',
    marginLeft: 8,
    fontWeight: 'bold',
    fontSize: 14,
  },
  currentDateCell: {
    backgroundColor: '#4A90E2',
    borderRadius: 25,
    transform: [{ scale: 0.95 }],
  },
  currentDateText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  todayBadge: {
    color: '#4A90E2',
    fontSize: 14,
    fontWeight: 'normal',
  },
});
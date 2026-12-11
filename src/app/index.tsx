
import React, { useEffect, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import {
  addItem,
  deleteItem,
  ItemStatus,
  LostFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../../services/itemService";

type FilterOption = "All" | "Lost" | "Found";

export default function HomeScreen() {
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterOption>("All");

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener Error:", error);
        Alert.alert("Connection Error", "Could not sync with Firebase.");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredItems = useMemo(() => {
    if (filter === "All") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const lostCount = items.filter(
    (item) => item.status === "Lost"
  ).length;

  const foundCount = items.filter(
    (item) => item.status === "Found"
  ).length;

  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("Lost");
    setModalVisible(true);
  };

  const openEditModal = (item: LostFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert(
        "Missing Fields",
        "Please fill in all fields before saving."
      );
      return;
    }

    try {
      setSubmitting(true);

      if (editingId) {
        await updateItem(editingId, {
          title,
          location,
          contact,
          status,
        });
      } else {
        await addItem({
          title,
          location,
          contact,
          status,
        });
      }

      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: LostFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);
      Alert.alert("Error", "Could not update status.");
    }
  };

  const handleDelete = (item: LostFoundItem) => {
    Alert.alert(
      "Delete Notice",
      `Are you sure you want to delete "${item.title}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error:", error);
              Alert.alert("Error", "Could not delete item.");
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: { item: LostFoundItem }) => {
    const isLost = item.status === "Lost";

    return (
      <View style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle}>{item.title}</Text>

          <View
            style={[
              styles.statusBadge,
              isLost ? styles.lostBadge : styles.foundBadge,
            ]}
          >
            <Text
              style={[
                styles.statusBadgeText,
                isLost ? styles.lostText : styles.foundText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="location-outline"
            size={17}
            color="#94a3b8"
          />
          <Text style={styles.infoText}>{item.location}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="call-outline"
            size={17}
            color="#94a3b8"
          />
          <Text style={styles.infoText}>{item.contact}</Text>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => handleToggleStatus(item)}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={15}
              color="#2563eb"
            />
            <Text style={styles.toggleButtonText}>
              {isLost ? "Mark as Found" : "Mark as Lost"}
            </Text>
          </TouchableOpacity>

          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => openEditModal(item)}
            >
              <Ionicons
                name="create-outline"
                size={19}
                color="#64748b"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.iconButton, styles.deleteIconButton]}
              onPress={() => handleDelete(item)}
            >
              <Ionicons
                name="trash-outline"
                size={19}
                color="#dc2626"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Campus Lost & Found</Text>
          <Text style={styles.headerSubtitle}>
            Live Cloud Sync via Firebase
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addButton}
          onPress={openCreateModal}
        >
          <Ionicons name="add" size={23} color="#ffffff" />
          <Text style={styles.addButtonText}>Post</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.lostSummaryCard}>
          <Text style={styles.lostNumber}>{lostCount}</Text>
          <Text style={styles.summaryLabel}>Lost Items</Text>
        </View>

        <View style={styles.foundSummaryCard}>
          <Text style={styles.foundNumber}>{foundCount}</Text>
          <Text style={styles.summaryLabel}>Found Items</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {(["All", "Lost", "Found"] as const).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.filterButton,
              filter === tab && styles.activeFilter,
            ]}
            onPress={() => setFilter(tab)}
          >
            <Text
              style={[
                styles.filterText,
                filter === tab && styles.activeFilterText,
              ]}
            >
              {tab}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Items List */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563eb"
          style={styles.loader}
        />
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="cloud-done-outline"
                size={48}
                color="#cbd5e1"
              />

              <Text style={styles.emptyTitle}>
                No items posted yet
              </Text>

              <Text style={styles.emptySubtitle}>
                Tap "+ Post" to add the first notice to Firebase.
              </Text>
            </View>
          }
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackground}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Notice" : "Post New Notice"}
              </Text>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color="#64748b"
                />
              </TouchableOpacity>
            </View>

            {/* Status Selection */}
            <Text style={styles.inputLabel}>Status</Text>

            <View style={styles.statusSelector}>
              <TouchableOpacity
                style={[
                  styles.statusOption,
                  status === "Lost" && styles.selectedLost,
                ]}
                onPress={() => setStatus("Lost")}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === "Lost" && styles.selectedStatusText,
                  ]}
                >
                  Lost
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusOption,
                  status === "Found" && styles.selectedFound,
                ]}
                onPress={() => setStatus("Found")}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === "Found" && styles.selectedStatusText,
                  ]}
                >
                  Found
                </Text>
              </TouchableOpacity>
            </View>

            {/* Item Name */}
            <Text style={styles.inputLabel}>Item Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter item name"
              value={title}
              onChangeText={setTitle}
            />

            {/* Location */}
            <Text style={styles.inputLabel}>Location</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter location"
              value={location}
              onChangeText={setLocation}
            />

            {/* Contact Number */}
            <Text style={styles.inputLabel}>Contact Number</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter contact number"
              value={contact}
              onChangeText={setContact}
            />

            {/* Submit Button */}
            <TouchableOpacity
              style={styles.publishButton}
              onPress={handleSave}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.publishButtonText}>
                  {editingId ? "Update Notice" : "Publish to Cloud"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerTitle: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#1e293b",
  },

  headerSubtitle: {
    fontSize: 11,
    color: "#64748b",
    marginTop: 4,
  },

  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2563eb",
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 3,
  },

  addButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
  },

  summaryContainer: {
    flexDirection: "row",
    paddingHorizontal: 18,
    gap: 12,
    marginBottom: 15,
  },

  lostSummaryCard: {
    flex: 1,
    backgroundColor: "#fff1f2",
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: "center",
  },

  foundSummaryCard: {
    flex: 1,
    backgroundColor: "#f0fdf4",
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: "center",
  },

  lostNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#dc2626",
  },

  foundNumber: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#16a34a",
  },

  summaryLabel: {
    fontSize: 11,
    color: "#475569",
    marginTop: 5,
  },

  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 18,
    gap: 8,
    marginBottom: 12,
  },

  filterButton: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },

  activeFilter: {
    backgroundColor: "#0f172a",
  },

  filterText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },

  activeFilterText: {
    color: "#ffffff",
  },

  loader: {
    marginTop: 50,
  },

  listContent: {
    paddingHorizontal: 18,
    paddingTop: 5,
    paddingBottom: 25,
    flexGrow: 1,
  },

  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 95,
  },

  emptyTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#475569",
    marginTop: 18,
  },

  emptySubtitle: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 8,
    textAlign: "center",
  },

  itemCard: {
    backgroundColor: "#ffffff",
    borderRadius: 13,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    elevation: 2,
  },

  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },

  itemTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: "bold",
    color: "#1e293b",
    marginRight: 8,
  },

  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 15,
  },

  lostBadge: {
    backgroundColor: "#fee2e2",
  },

  foundBadge: {
    backgroundColor: "#dcfce7",
  },

  statusBadgeText: {
    fontSize: 10,
    fontWeight: "bold",
  },

  lostText: {
    color: "#dc2626",
  },

  foundText: {
    color: "#16a34a",
  },

  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 8,
  },

  infoText: {
    fontSize: 11,
    color: "#64748b",
  },

  cardDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginVertical: 10,
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
  },

  toggleButtonText: {
    fontSize: 10,
    fontWeight: "600",
    color: "#2563eb",
  },

  rightActions: {
    flexDirection: "row",
    gap: 8,
  },

  iconButton: {
    width: 32,
    height: 32,
    backgroundColor: "#f1f5f9",
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  deleteIconButton: {
    backgroundColor: "#fff1f2",
  },

  modalBackground: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15,23,42,0.48)",
  },

  modalContent: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 28,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 23,
  },

  modalTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1e293b",
  },

  inputLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
    marginTop: 12,
  },

  statusSelector: {
    flexDirection: "row",
    gap: 10,
  },

  statusOption: {
    flex: 1,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    alignItems: "center",
  },

  selectedLost: {
    backgroundColor: "#dc2626",
    borderColor: "#dc2626",
  },

  selectedFound: {
    backgroundColor: "#16a34a",
    borderColor: "#16a34a",
  },

  statusOptionText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },

  selectedStatusText: {
    color: "#ffffff",
  },

  input: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 12,
    color: "#1e293b",
  },

  publishButton: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 22,
  },

  publishButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "bold",
  },
});

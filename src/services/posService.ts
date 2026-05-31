import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp, 
  getDocs,
  writeBatch,
  getDoc,
  deleteDoc,
  increment,
  setDoc
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { POSTable, POSOrder, POSServiceSession, PrinterSettings, Customer } from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errorMessage = error instanceof Error ? error.message : String(error);
  
  // Log detailed error for developers
  console.error(`POS System Error [${operationType}] at ${path}:`, error);
  
  // Throw a cleaner error for the UI
  throw new Error(errorMessage);
}

/**
 * Monitor all tables for a specific restaurant
 */
export function monitorTables(restaurantId: string, callback: (tables: POSTable[]) => void) {
  const q = query(
    collection(db, 'pos_tables'),
    where('restaurantId', '==', restaurantId)
  );

  return onSnapshot(q, (snapshot) => {
    const tables = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as POSTable[];
    
    // Sort tables by number numerically
    tables.sort((a, b) => {
      const numA = parseInt(a.number) || 0;
      const numB = parseInt(b.number) || 0;
      return numA - numB;
    });
    
    callback(tables);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'pos_tables');
  });
}

/**
 * Initialize default tables for a new restaurant
 */
export async function initializeTables(restaurantId: string, count: number = 10) {
  try {
    const q = query(collection(db, 'pos_tables'), where('restaurantId', '==', restaurantId));
    const existing = await getDocs(q);
    
    if (!existing.empty) return;

    const batch = writeBatch(db);
    for (let i = 1; i <= count; i++) {
      const tableRef = doc(collection(db, 'pos_tables'));
      batch.set(tableRef, {
        restaurantId,
        number: String(i),
        status: 'available',
        type: 'table',
        createdAt: serverTimestamp()
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pos_tables');
  }
}

/**
 * Update order status
 */
export async function updateOrderStatus(orderId: string, status: 'open' | 'completed' | 'cancelled' | 'preparing' | 'on_the_way') {
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    await updateDoc(orderRef, { 
      status,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pos_orders/${orderId}`);
  }
}

/**
 * Add a new table or room
 */
export async function addTable(restaurantId: string, tableData: { number: string, type: 'table' | 'ps' | 'room' }) {
  try {
    await addDoc(collection(db, 'pos_tables'), {
      ...tableData,
      restaurantId,
      status: 'available',
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'pos_tables');
  }
}

/**
 * Update an existing table or room
 */
export async function updateTable(tableId: string, tableData: Partial<POSTable>) {
  try {
    await updateDoc(doc(db, 'pos_tables', tableId), tableData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `pos_tables/${tableId}`);
  }
}

/**
 * Delete a table or room
 */
export async function deleteTable(tableId: string) {
  try {
    console.log('Attempting to delete table:', tableId);
    // Only allow deleting available tables
    const tableRef = doc(db, 'pos_tables', tableId);
    const snap = await getDoc(tableRef);
    
    if (!snap.exists()) {
      console.warn('Table document not found:', tableId);
      return;
    }
    
    const data = snap.data();
    if (data.status === 'occupied') {
      throw new Error('لا يمكن حذف طاولة مشغولة حالياً لأنها تحتوي على طلب مفتوح');
    }
    
    await deleteDoc(tableRef);
    console.log('Successfully deleted table:', tableId);
  } catch (error) {
    console.error('Failed to delete table:', error);
    handleFirestoreError(error, OperationType.DELETE, `pos_tables/${tableId}`);
  }
}

/**
 * Monitor a specific active order
 */
export function monitorActiveOrder(orderId: string, callback: (order: POSOrder) => void) {
  const path = `pos_orders/${orderId}`;
  return onSnapshot(doc(db, 'pos_orders', orderId), (doc) => {
    if (doc.exists()) {
      callback({ id: doc.id, ...doc.data() } as POSOrder);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, path);
  });
}

/**
 * Create a new bill/order for a table
 */
export async function createOrder(restaurantId: string, tableId: string, tableNumber: string, additionalData?: any) {
  try {
    const orderRef = await addDoc(collection(db, 'pos_orders'), {
      restaurantId,
      tableId,
      tableNumber,
      status: 'open',
      items: [],
      sessions: [],
      total: 0,
      createdAt: serverTimestamp(),
      ...additionalData
    });

    // Mark table as occupied
    await updateDoc(doc(db, 'pos_tables', tableId), {
      status: 'occupied',
      activeOrderId: orderRef.id
    });

    return orderRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'create_order');
  }
}

/**
 * Add a product to an existing order
 */
export async function addItemToOrder(orderId: string, item: any) {
  const path = `pos_orders/${orderId}`;
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (!orderSnap.exists()) return;
    
    const data = orderSnap.data() as POSOrder;
    const items = [...(data.items || [])];
    
    // Check if item already exists, increment if so
    const existingIndex = items.findIndex(i => i.productId === item.productId && i.name === item.name);
    if (existingIndex > -1) {
      items[existingIndex].quantity += 1;
    } else {
      items.push({
        id: Math.random().toString(36).substr(2, 9),
        ...item,
        addedAt: new Date().toISOString()
      });
    }

    // Recalculate total
    const newTotal = calculateOrderTotal({ ...data, items });

    await updateDoc(orderRef, {
      items,
      total: newTotal
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Update the quantity of an item in the order
 */
export async function updateItemQuantity(orderId: string, itemId: string, delta: number) {
  const path = `pos_orders/${orderId}`;
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (!orderSnap.exists()) return;
    
    const data = orderSnap.data() as POSOrder;
    const items = [...(data.items || [])];
    const itemIndex = items.findIndex(i => i.id === itemId);
    
    if (itemIndex > -1) {
      items[itemIndex].quantity = Math.max(1, items[itemIndex].quantity + delta);
    }

    const newTotal = calculateOrderTotal({ ...data, items });

    await updateDoc(orderRef, {
      items,
      total: newTotal
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Remove an item (or decrease quantity) from an order
 */
export async function removeItemFromOrder(orderId: string, itemId: string) {
  const path = `pos_orders/${orderId}`;
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (!orderSnap.exists()) return;
    
    const data = orderSnap.data() as POSOrder;
    const items = (data.items || []).filter(i => i.id !== itemId);
    
    const newTotal = calculateOrderTotal({ ...data, items });

    await updateDoc(orderRef, {
      items,
      total: newTotal
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Start a timed session (PlayStation / Room)
 */
export async function startServiceSession(orderId: string, sessionData: any) {
  const path = `pos_orders/${orderId}`;
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (!orderSnap.exists()) return;
    
    const data = orderSnap.data() as POSOrder;
    const sessions = [...(data.sessions || [])];
    
    sessions.push({
      id: Math.random().toString(36).substr(2, 9),
      ...sessionData,
      startTime: new Date().toISOString(),
      status: 'running'
    });

    await updateDoc(orderRef, { sessions });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Stop a timed session and calculate cost
 */
export async function stopServiceSession(orderId: string, sessionId: string) {
  const path = `pos_orders/${orderId}`;
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (!orderSnap.exists()) return;
    
    const data = orderSnap.data() as POSOrder;
    const sessions = [...(data.sessions || [])];
    const sessionIndex = sessions.findIndex(s => s.id === sessionId);
    
    if (sessionIndex === -1) return;
    
    const session = sessions[sessionIndex];
    const startTime = new Date(session.startTime).getTime();
    const endTime = new Date().getTime();
    
    // Calculate actual minutes and hours
    const durationMs = endTime - startTime;
    const actualMinutes = Math.max(1, Math.ceil(durationMs / (1000 * 60)));
    const hours = actualMinutes / 60;
    const total = Math.ceil(hours * session.pricePerHour);

    sessions[sessionIndex] = {
      ...session,
      endTime: new Date().toISOString(),
      durationMinutes: actualMinutes,
      total,
      status: 'completed'
    };

    const newTotal = calculateOrderTotal({ ...data, sessions });

    await updateDoc(orderRef, {
      sessions,
      total: newTotal
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Increment shift sales and orders count for a staff member
 */
export async function incrementShiftSales(restaurantId: string, staffId: string, staffName: string, amount: number, branch: string = 'الفرع الرئيسي') {
  try {
    const q = query(
      collection(db, 'pos_shifts'),
      where('restaurantId', '==', restaurantId),
      where('staffId', '==', staffId),
      where('status', '==', 'active')
    );
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      const shiftDoc = snap.docs[0];
      const shiftRef = doc(db, 'pos_shifts', shiftDoc.id);
      const currentSales = Number(shiftDoc.data().salesTotal || 0);
      const currentOrders = Number(shiftDoc.data().ordersCount || 0);
      await updateDoc(shiftRef, {
        salesTotal: currentSales + amount,
        ordersCount: currentOrders + 1
      });
    } else {
      // Create an automatic active shift fallback
      const shiftRef = doc(collection(db, 'pos_shifts'));
      await setDoc(shiftRef, {
        id: shiftRef.id,
        restaurantId,
        staffId,
        staffName,
        clockIn: new Date().toISOString(),
        status: 'active',
        ordersCount: 1,
        salesTotal: amount,
        branch
      });
    }
  } catch (err) {
    console.error("Failed to increment shift sales:", err);
  }
}

/**
 * Close the order and clear the table
 */
export async function closeOrder(orderId: string, tableId?: string, closedByStaff?: { id: string; name: string }) {
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    
    if (!orderSnap.exists()) return;
    
    const data = orderSnap.data() as POSOrder;
    const sessions = [...(data.sessions || [])];
    const now = new Date();
    const nowIso = now.toISOString();
    let hasRunningSessions = false;

    // Stop all running sessions
    sessions.forEach((session, index) => {
      if (session.status === 'running') {
        const startTime = new Date(session.startTime).getTime();
        const endTime = now.getTime();
        const durationMs = endTime - startTime;
        const actualMinutes = Math.max(1, Math.ceil(durationMs / (1000 * 60)));
        const hours = actualMinutes / 60;
        const total = Math.ceil(hours * session.pricePerHour);

        sessions[index] = {
          ...session,
          endTime: nowIso,
          durationMinutes: actualMinutes,
          total,
          status: 'completed'
        };
        hasRunningSessions = true;
      }
    });

    const updates: any = {
      status: 'completed',
      completedAt: serverTimestamp()
    };

    if (closedByStaff) {
      updates.closedByStaffId = closedByStaff.id;
      updates.closedByStaffName = closedByStaff.name;
    }

    if (hasRunningSessions) {
      updates.sessions = sessions;
      updates.total = calculateOrderTotal({ ...data, sessions });
    }
    
    // Mark order as completed
    await updateDoc(orderRef, updates);

    // Calculate final total
    const finalTotal = updates.total !== undefined ? updates.total : (data.total || 0);

    // Increment sales for the closing staff member
    if (closedByStaff) {
      await incrementShiftSales(
        data.restaurantId || '',
        closedByStaff.id,
        closedByStaff.name,
        finalTotal,
        (data as any).branch || 'الفرع الرئيسي'
      );
    }

    // Also increment sales for the waiter who created/served the order if they are different from the closing staff
    const orderWaiterId = (data as any).waiterId;
    const orderWaiterName = (data as any).waiterName;
    if (orderWaiterId && (!closedByStaff || closedByStaff.id !== orderWaiterId)) {
      await incrementShiftSales(
        data.restaurantId || '',
        orderWaiterId,
        orderWaiterName || 'ويتر',
        finalTotal,
        (data as any).branch || 'الفرع الرئيسي'
      );
    }

    // Mark table as available
    if (tableId) {
      await updateDoc(doc(db, 'pos_tables', tableId), {
        status: 'available',
        activeOrderId: null
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'close_order');
  }
}

/**
 * Transfer an order to a different table
 */
export async function transferOrder(orderId: string, oldTableId: string, newTableId: string, newTableNumber: string) {
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    const orderSnap = await getDoc(orderRef);
    if (!orderSnap.exists()) return;
    const sourceOrder = { id: orderSnap.id, ...orderSnap.data() } as POSOrder;

    const newTableRef = doc(db, 'pos_tables', newTableId);
    const newTableSnap = await getDoc(newTableRef);
    if (!newTableSnap.exists()) return;
    const targetTable = newTableSnap.data();

    const batch = writeBatch(db);

    if (targetTable.activeOrderId && targetTable.activeOrderId !== orderId) {
      // MERGE LOGIC: Merge products and services (PlayStation/Rooms)
      const targetOrderRef = doc(db, 'pos_orders', targetTable.activeOrderId);
      const targetOrderSnap = await getDoc(targetOrderRef);
      if (targetOrderSnap.exists()) {
        const targetOrder = { id: targetOrderSnap.id, ...targetOrderSnap.data() } as POSOrder;
        
        // Merge items (Food/Drinks) - grouped by productId and name to handle variants correctly
        const mergedItems = [...(targetOrder.items || [])];
        (sourceOrder.items || []).forEach(sourceItem => {
          const existingIndex = mergedItems.findIndex(i => 
            i.productId === sourceItem.productId && i.name === sourceItem.name
          );
          if (existingIndex > -1) {
            mergedItems[existingIndex].quantity += sourceItem.quantity;
          } else {
            mergedItems.push(sourceItem);
          }
        });

        // Merge sessions (PlayStation / Services)
        // All sessions (completed or running) are combined into the target order
        const mergedSessions = [...(targetOrder.sessions || []), ...(sourceOrder.sessions || [])];

        // Update target order with merged content
        batch.update(targetOrderRef, {
          items: mergedItems,
          sessions: mergedSessions,
          total: calculateOrderTotal({ items: mergedItems, sessions: mergedSessions })
        });

        // Delete source order as it's now merged
        batch.delete(orderRef);
      }
    } else {
      // SIMPLE TRANSFER: Move order to empty table
      batch.update(orderRef, {
        tableId: newTableId,
        tableNumber: newTableNumber
      });
      batch.update(newTableRef, {
        status: 'occupied',
        activeOrderId: orderId
      });
    }

    // Clear source table
    const oldTableRef = doc(db, 'pos_tables', oldTableId);
    batch.update(oldTableRef, {
      status: 'available',
      activeOrderId: null
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'transfer_order');
  }
}

/**
 * Create a new delivery order
 */
export async function createDeliveryOrder(restaurantId: string, customerInfo: { name: string, phone: string, address: string, secondaryPhone?: string, secondaryAddress?: string }, additionalData?: any) {
  try {
    // 1. Create/Update customer record for future use
    await createOrUpdateCustomer(restaurantId, customerInfo);

    // 2. Create the order
    const orderRef = await addDoc(collection(db, 'pos_orders'), {
      restaurantId,
      customerInfo,
      isDelivery: true,
      status: 'open',
      items: [],
      sessions: [],
      total: 0,
      createdAt: serverTimestamp(),
      ...additionalData
    });
    return orderRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'create_delivery_order');
  }
}

/**
 * Search for a customer by phone number
 */
export async function getCustomerByPhone(restaurantId: string, phone: string): Promise<Customer | null> {
  try {
    const q = query(
      collection(db, 'restaurants', restaurantId, 'customers'),
      where('phone', '==', phone)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() } as Customer;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'get_customer_by_phone');
    return null;
  }
}

/**
 * Create or update a customer record
 */
export async function createOrUpdateCustomer(restaurantId: string, customerData: { name: string, phone: string, address: string, secondaryPhone?: string, secondaryAddress?: string }) {
  try {
    const q = query(
      collection(db, 'restaurants', restaurantId, 'customers'),
      where('phone', '==', customerData.phone)
    );
    const snap = await getDocs(q);

    if (snap.empty) {
      // Create new customer
      await addDoc(collection(db, 'restaurants', restaurantId, 'customers'), {
        ...customerData,
        restaurantId,
        totalOrders: 1,
        lastOrderAt: serverTimestamp(),
        createdAt: serverTimestamp()
      });
    } else {
      // Update existing customer
      const customerDoc = snap.docs[0];
      await updateDoc(doc(db, 'restaurants', restaurantId, 'customers', customerDoc.id), {
        name: customerData.name,
        address: customerData.address,
        secondaryPhone: customerData.secondaryPhone || null,
        secondaryAddress: customerData.secondaryAddress || null,
        totalOrders: increment(1),
        lastOrderAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'create_or_update_customer');
  }
}

/**
 * Monitor all customers for a specific restaurant
 */
export function monitorCustomers(restaurantId: string, callback: (customers: Customer[]) => void) {
  const q = query(
    collection(db, 'restaurants', restaurantId, 'customers')
  );

  return onSnapshot(q, (snapshot) => {
    const customers = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Customer[];
    
    // Sort by name or last order
    customers.sort((a, b) => (b.lastOrderAt?.toMillis?.() || 0) - (a.lastOrderAt?.toMillis?.() || 0));
    
    callback(customers);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'customers');
  });
}

/**
 * Reset an order by clearing items and sessions
 */
export async function resetOrder(orderId: string) {
  const path = `pos_orders/${orderId}`;
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    await updateDoc(orderRef, {
      items: [],
      sessions: [],
      total: 0
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Monitor order history (completed orders) for a specific restaurant
 */
export function monitorHistory(restaurantId: string, callback: (orders: POSOrder[]) => void) {
  const q = query(
    collection(db, 'pos_orders'),
    where('restaurantId', '==', restaurantId),
    where('status', '==', 'completed')
  );

  return onSnapshot(q, (snapshot) => {
    const orders = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as POSOrder[];
    
    // Sort by completion time (most recent first)
    orders.sort((a, b) => {
      const timeA = (a as any).completedAt?.toMillis?.() || new Date(a.createdAt as any).getTime();
      const timeB = (b as any).completedAt?.toMillis?.() || new Date(b.createdAt as any).getTime();
      return timeB - timeA;
    });
    
    callback(orders);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'pos_orders_history');
  });
}

/**
 * Monitor all active orders for a specific restaurant
 */
export function monitorAllActiveOrders(restaurantId: string, callback: (orders: POSOrder[]) => void) {
  const q = query(
    collection(db, 'pos_orders'),
    where('restaurantId', '==', restaurantId),
    where('status', 'in', ['open', 'preparing', 'on_the_way'])
  );

  return onSnapshot(q, (snapshot) => {
    callback(snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as POSOrder[]);
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, 'pos_orders_active');
  });
}

/**
 * Monitor printer settings for a restaurant
 */
export function monitorPrinterSettings(restaurantId: string, callback: (settings: PrinterSettings | null) => void) {
  return onSnapshot(doc(db, 'pos_printer_settings', restaurantId), (doc) => {
    if (doc.exists()) {
      callback(doc.data() as PrinterSettings);
    } else {
      callback(null);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, `pos_printer_settings/${restaurantId}`);
  });
}

/**
 * Save printer settings
 */
export async function savePrinterSettings(settings: PrinterSettings) {
  try {
    await setDoc(doc(db, 'pos_printer_settings', settings.restaurantId), settings);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `pos_printer_settings/${settings.restaurantId}`);
  }
}

/**
 * Delete an order and clear the table (useful for empty/stuck orders)
 */
export async function deleteOrder(orderId: string, tableId?: string) {
  try {
    const orderRef = doc(db, 'pos_orders', orderId);
    
    // 1. Delete the order document
    await deleteDoc(orderRef);

    // 2. Clear the table status
    if (tableId) {
      await updateDoc(doc(db, 'pos_tables', tableId), {
        status: 'available',
        activeOrderId: null
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `pos_orders/${orderId}`);
  }
}

/**
 * Send order details to customer via WhatsApp
 */
export function sendWhatsAppOrderNotification(order: POSOrder, restaurantName: string = 'مطعمنا') {
  const phone = order.customerInfo?.phone || order.customerInfo?.secondaryPhone;
  if (!phone) {
    alert('عذراً، لم يتم العثور على رقم هاتف لهذا الطلب.');
    return;
  }

  const customerName = order.customerInfo?.name || 'عميلنا العزيز';
  const orderNumber = order.id.slice(-4).toUpperCase();

  // Format the message with better visual structure for WhatsApp
  let message = `*اهلا بيك عميلنا العزيز: ${customerName}* 👋\n`;
  message += `هذه الرسالة بخصوص فاتورة بيع رقم: *#${orderNumber}*\n\n`;

  message += `━━━━━━━━━━━━━━━━━\n`;
  message += `*📦 تفاصيل الطلب:*\n\n`;

  if (order.items && order.items.length > 0) {
    order.items.forEach(item => {
      const itemTotal = (item.price * item.quantity).toFixed(2);
      message += `• *${item.name}*\n`;
      message += `  ${item.quantity} × ${item.price.toFixed(2)} = *${itemTotal} ج.م*\n`;
      message += `┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈\n`;
    });
  }

  if (order.sessions && order.sessions.length > 0) {
    order.sessions.forEach(session => {
      const total = (session.total || 0).toFixed(2);
      message += `• *${session.name}* (خدمة)\n`;
      message += `  السعر: *${total} ج.م*\n`;
      message += `┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈\n`;
    });
  }

  message += `\n`;
  message += `*💰 إجمالي الفاتورة:* ${order.total.toFixed(2)} جنيها\n`;
  message += `*✅ المطلوب دفعه:* *${order.total.toFixed(2)} جنيها*\n`;
  message += `━━━━━━━━━━━━━━━━━\n\n`;
  
  if (order.isDelivery) {
    message += `*الطلب الخاص بك في الطريق إليك الآن 🛵!*\n\n`;
  }
  
  message += `شكراً لاختياركم *${restaurantName}* ❤️`;

  // Clean phone number: remove any non-digit characters
  let cleanPhone = phone.replace(/\D/g, '');
  
  // If number starts with 0 and doesn't have country code, add Egypt's code (20) as default
  if (cleanPhone.startsWith('0') && cleanPhone.length === 11) {
    cleanPhone = '20' + cleanPhone.substring(1);
  } else if (cleanPhone.length === 10 && !cleanPhone.startsWith('20')) {
    cleanPhone = '20' + cleanPhone;
  }

  // Encode and open WhatsApp URL using api.whatsapp.com which is more stable
  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedMessage}`;
  
  window.open(whatsappUrl, '_blank');
}

/**
 * Send order on the way notification to customer via WhatsApp
 */
export function sendWhatsAppOnTheWayNotification(order: POSOrder, restaurantName: string = 'مطعمنا') {
  const phone = order.customerInfo?.phone || order.customerInfo?.secondaryPhone;
  if (!phone) {
    alert('عذراً، لم يتم العثور على رقم هاتف لهذا الطلب.');
    return;
  }

  const customerName = order.customerInfo?.name || 'عميلنا العزيز';
  const orderNumber = order.id.slice(-4).toUpperCase();

  let message = `*اهلا بيك عميلنا العزيز: ${customerName}* 👋\n\n`;
  message += `هذه الرسالة بخصوص طلبك رقم: *#${orderNumber}*\n\n`;
  message += `*الطلب الخاص بك في الطريق إليك الآن 🛵!*\n\n`;
  message += `شكراً لاختياركم *${restaurantName}* ❤️`;

  // Clean phone number
  let cleanPhone = phone.replace(/\D/g, '');
  if (cleanPhone.startsWith('0') && cleanPhone.length === 11) {
    cleanPhone = '20' + cleanPhone.substring(1);
  } else if (cleanPhone.length === 10 && !cleanPhone.startsWith('20')) {
    cleanPhone = '20' + cleanPhone;
  }

  const encodedMessage = encodeURIComponent(message);
  const whatsappUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodedMessage}`;
  window.open(whatsappUrl, '_blank');
}

/**
 * Helper to calculate the grand total of an order
 */
function calculateOrderTotal(order: any): number {
  const itemsTotal = (order.items || []).reduce((acc: number, item: any) => 
    acc + (item.price * (item.quantity ?? 1)), 0);
    
  const sessionsTotal = (order.sessions || []).reduce((acc: number, session: any) => 
    acc + (session.total || 0), 0);
    
  return Number((itemsTotal + sessionsTotal).toFixed(2));
}

/**
 * Log a waiter or staff activity
 */
export async function logActivity(restaurantId: string, logData: {
  userId: string;
  userName: string;
  role: string;
  action: 'order_creation' | 'order_edit' | 'item_cancel' | 'table_transfer' | 'shift_login' | 'shift_logout';
  tableNumber?: string;
  details: string;
  branch?: string;
}) {
  try {
    const logRef = doc(collection(db, 'pos_activity_logs'));
    await setDoc(logRef, {
      id: logRef.id,
      restaurantId,
      ...logData,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
}

/**
 * Start a new shift for a waiter or staff member
 */
export async function startWaiterShift(restaurantId: string, staffId: string, staffName: string, branch: string = 'الفرع الرئيسي') {
  try {
    // Check if there is already an active shift for this staff member
    const q = query(
      collection(db, 'pos_shifts'),
      where('restaurantId', '==', restaurantId),
      where('staffId', '==', staffId),
      where('status', '==', 'active')
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs[0].id; // Return existing active shift ID
    }

    const shiftRef = doc(collection(db, 'pos_shifts'));
    await setDoc(shiftRef, {
      id: shiftRef.id,
      restaurantId,
      staffId,
      staffName,
      clockIn: new Date().toISOString(),
      status: 'active',
      ordersCount: 0,
      salesTotal: 0,
      branch
    });
    
    // Log clock in activity
    await logActivity(restaurantId, {
      userId: staffId,
      userName: staffName,
      role: 'staff',
      action: 'shift_login',
      details: `تسجيل حضور وبدء الوردية للفرع ${branch}`,
      branch
    });

    return shiftRef.id;
  } catch (err) {
    console.error("Failed to start waiter shift:", err);
    throw err;
  }
}

/**
 * End an active shift for a waiter
 */
export async function endWaiterShift(restaurantId: string, shiftId: string, staffId: string, staffName: string) {
  try {
    const shiftRef = doc(db, 'pos_shifts', shiftId);
    await updateDoc(shiftRef, {
      clockOut: new Date().toISOString(),
      status: 'completed'
    });

    // Log clock out activity
    await logActivity(restaurantId, {
      userId: staffId,
      userName: staffName,
      role: 'staff',
      action: 'shift_logout',
      details: 'تسجيل الانصراف وإنهاء الوردية',
    });
  } catch (err) {
    console.error("Failed to end waiter shift:", err);
    throw err;
  }
}

/**
 * Monitor active/completed waiter shifts for a restaurant
 */
export function monitorWaiterShifts(restaurantId: string, callback: (shifts: any[]) => void) {
  const q = query(
    collection(db, 'pos_shifts'),
    where('restaurantId', '==', restaurantId)
  );
  return onSnapshot(q, (snapshot) => {
    const shifts = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    // Sort by clockIn descending
    shifts.sort((a: any, b: any) => new Date(b.clockIn).getTime() - new Date(a.clockIn).getTime());
    callback(shifts);
  });
}

/**
 * Save table assignment configuration
 */
export async function saveTableAssignment(restaurantId: string, waiterId: string, waiterName: string, tableIds: string[]) {
  try {
    const docId = `${restaurantId}_${waiterId}`;
    await setDoc(doc(db, 'pos_table_assignments', docId), {
      id: docId,
      restaurantId,
      waiterId,
      waiterName,
      tableIds
    });
  } catch (err) {
    console.error("Failed to save table assignment:", err);
    throw err;
  }
}

/**
 * Monitor table assignments for a restaurant
 */
export function monitorTableAssignments(restaurantId: string, callback: (assignments: any[]) => void) {
  const q = query(
    collection(db, 'pos_table_assignments'),
    where('restaurantId', '==', restaurantId)
  );
  return onSnapshot(q, (snapshot) => {
    const assignments = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    callback(assignments);
  });
}

/**
 * Monitor activity logs
 */
export function monitorActivityLogs(restaurantId: string, callback: (logs: any[]) => void) {
  const q = query(
    collection(db, 'pos_activity_logs'),
    where('restaurantId', '==', restaurantId)
  );
  return onSnapshot(q, (snapshot) => {
    const logs = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    // Sort by timestamp descending
    logs.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    callback(logs);
  });
}

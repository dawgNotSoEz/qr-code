import { collection, addDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '../config/firebase';

const REG_COLLECTION = 'registrations';

export async function createRegistration(reg) {
  const col = collection(db, REG_COLLECTION);
  const doc = await addDoc(col, reg);
  return doc.id;
}

export async function findByEmail(email) {
  const col = collection(db, REG_COLLECTION);
  const q = query(col, where('email', '==', email));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

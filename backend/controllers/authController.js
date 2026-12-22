import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { db } from '../config/database.js';
import { JWT_SECRET } from '../config/security.js';
const createToken = (user) => jwt.sign({ uid: user.uid, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
const publicUser = ({ passwordHash, ...user }) => user;

export const signup = async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!name || !email || !password) return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    if (password.length < 8) return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    const users = (await db.ref('users').once('value')).val() || {};
    if (Object.values(users).some((user) => user.email === email)) return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    const now = new Date().toISOString();
    const user = { uid: randomUUID(), name, email, role: 'student', targetRole: '', college: '', graduationYear: '', skills: [], createdAt: now, updatedAt: now, passwordHash: await bcrypt.hash(password, 12) };
    await db.ref(`users/${user.uid}`).set(user);
    const token = createToken(user);
    return res.status(201).json({ success: true, message: 'Account created successfully.', token, user: publicUser(user) });
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ success: false, message: 'Failed to create account.' });
  }
};

export const login = async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const users = (await db.ref('users').once('value')).val() || {};
    const user = Object.values(users).find((item) => item.email === email);
    if (!user || !(await bcrypt.compare(password, user.passwordHash || ''))) return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return res.json({ success: true, token: createToken(user), user: publicUser(user) });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Failed to login.' });
  }
};

export const createUserProfile = async (req, res) => {
  try {
    const ref = db.ref(`users/${req.uid}`);
    const snapshot = await ref.once('value');
    if (snapshot.exists()) return res.json({ success: true, message: 'User profile already exists', user: publicUser(snapshot.val()) });
    return res.status(404).json({ success: false, message: 'User profile not found.' });
  } catch (error) { return res.status(500).json({ success: false, message: 'Failed to create user profile.' }); }
};

export const getUserProfile = async (req, res) => {
  try {
    const snapshot = await db.ref(`users/${req.uid}`).once('value');
    if (!snapshot.exists()) return res.status(404).json({ success: false, message: 'User profile not found.' });
    return res.json({ success: true, user: publicUser(snapshot.val()) });
  } catch (error) { return res.status(500).json({ success: false, message: 'Failed to fetch user profile.' }); }
};

export const updateUserProfile = async (req, res) => {
  try {
    const allowed = ['name', 'targetRole', 'college', 'graduationYear', 'skills'];
    const updates = Object.fromEntries(Object.entries(req.body || {}).filter(([key]) => allowed.includes(key)));
    updates.updatedAt = new Date().toISOString();
    await db.ref(`users/${req.uid}`).update(updates);
    const user = (await db.ref(`users/${req.uid}`).once('value')).val();
    return res.json({ success: true, user: publicUser(user) });
  } catch (error) { return res.status(500).json({ success: false, message: 'Failed to update profile.' }); }
};

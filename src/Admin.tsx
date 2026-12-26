import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Modal, Platform, RefreshControl, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { ArrowLeft, Check, ClipboardList, Edit3, ImagePlus, KeyRound, LogOut, Package, Phone, Plus, RefreshCw, Save, ShieldCheck, Truck, X } from 'lucide-react-native';
import { api, ApiError } from './api';
import { auth, type LoginStep } from './auth';
import type { Order, Product, ProductImageInput, ProductInput } from './models';
import { messageOf, money, validateProduct } from './validation';
import { Button, colors, Empty, Field, IconButton, Notice, Segmented, styles } from './ui';

export function Admin() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  useEffect(() => { let mounted = true; auth.token().then(() => { if (mounted) setAuthenticated(true); }).catch(() => {}).finally(() => { if (mounted) setChecking(false); }); return () => { mounted = false; }; }, []);
  if (checking) return <View style={[styles.flex, { justifyContent: 'center' }]}><ActivityIndicator color={colors.green} /></View>;
  return authenticated ? <Dashboard onSignOut={() => setAuthenticated(false)} /> : <Login onSignedIn={() => setAuthenticated(true)} />;
}

function Login({ onSignedIn }: { onSignedIn(): void }) {
  const [mode, setMode] = useState<'login' | 'reset' | 'reset-confirm'>('login');
  const [step, setStep] = useState<LoginStep | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lock = useRef(false);
  const newPassword = step === 'new-password' || mode === 'reset-confirm';

  function resetView() { setMode('login'); setStep(null); setPassword(''); setConfirmPassword(''); setCode(''); setError(null); setNotice(null); }
  async function submit() {
    if (lock.current) return;
    setError(null); setNotice(null);
    if (!email.trim()) { setError('Enter your admin email address.'); return; }
    if (newPassword && (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/.test(password) || password !== confirmPassword)) {
      setError('Passwords must match and contain at least 12 characters with uppercase, lowercase, a number, and a symbol.'); return;
    }
    if ((step === 'code' || mode === 'reset-confirm') && !code.trim()) { setError('Enter the verification code.'); return; }
    if (mode === 'login' && step !== 'code' && !password) { setError('Enter your password.'); return; }
    lock.current = true; setBusy(true);
    try {
      if (mode === 'reset') { await auth.reset(email); setMode('reset-confirm'); setPassword(''); setNotice('If your account can be recovered, a verification code has been sent.'); return; }
      if (mode === 'reset-confirm') { await auth.finishReset(email, code, password); resetView(); setNotice('Password reset. You can now sign in.'); return; }
      const next = step ? await auth.confirm(step === 'code' ? code.trim() : password) : await auth.signIn(email, password);
      setPassword(''); setConfirmPassword(''); setCode('');
      if (next === 'signed-in') onSignedIn(); else setStep(next);
    } catch (error) { setError(messageOf(error)); }
    finally { setBusy(false); lock.current = false; }
  }

  return <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
    <View style={{ paddingTop: 24, gap: 12 }}><ShieldCheck size={34} strokeWidth={1.3} color={colors.green} /><Text style={styles.eyebrow}>THE FIELD & HERD WORKSPACE</Text>
      <Text style={styles.title}>{newPassword ? 'A fresh password.' : step === 'code' ? 'Verify your sign-in.' : mode === 'reset' ? 'Reset password.' : 'Welcome back.'}</Text>
      <Text style={styles.muted}>{newPassword ? 'Use 12+ characters with uppercase, lowercase, a number, and a symbol.' : 'Store administrator access.'}</Text></View>
    {!step && <Field label="Admin email" placeholder="you@example.com" autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} editable={!busy && mode !== 'reset-confirm'} />}
    {(step === 'code' || mode === 'reset-confirm') && <Field label="Verification code" keyboardType="number-pad" autoComplete="one-time-code" value={code} onChangeText={setCode} editable={!busy} />}
    {mode !== 'reset' && step !== 'code' && <Field label={newPassword ? 'New password' : 'Password'} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete={newPassword ? 'new-password' : 'current-password'} value={password} onChangeText={setPassword} editable={!busy} />}
    {newPassword && <Field label="Confirm new password" secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="new-password" value={confirmPassword} onChangeText={setConfirmPassword} editable={!busy} />}
    <Notice text={notice} success /><Notice text={error} />
    <Button label={newPassword ? 'Save password' : mode === 'reset' ? 'Send reset code' : step === 'code' ? 'Verify' : 'Sign in'} icon={KeyRound} loading={busy} onPress={submit} />
    {mode === 'login' && !step ? <Button label="Forgot password" secondary icon={KeyRound} disabled={busy} onPress={() => { setMode('reset'); setPassword(''); setError(null); }} /> : <Button label="Back to sign in" secondary icon={ArrowLeft} disabled={busy} onPress={resetView} />}
  </ScrollView></KeyboardAvoidingView>;
}

function Dashboard({ onSignOut }: { onSignOut(): void }) {
  const [tab, setTab] = useState<'orders' | 'products'>('orders');
  const [status, setStatus] = useState<'pending' | 'delivered'>('pending');
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const generation = useRef(0);
  const loadingRef = useRef(false);
  const mutationLock = useRef(false);

  async function handleError(error: unknown) {
    if ((error instanceof ApiError && error.status === 401) || /session has expired/i.test(messageOf(error))) {
      await auth.signOut(); onSignOut(); return;
    }
    setError(messageOf(error));
  }

  async function load(append = false) {
    if (append && loadingRef.current) return;
    const requestId = ++generation.current;
    loadingRef.current = true; setLoading(true); setError(null);
    try {
      const token = await auth.token();
      if (tab === 'products') {
        const result = await api.listAdminProducts(token);
        if (requestId === generation.current) setProducts(result.products);
      } else {
        const result = await api.listOrders(status, token, append && cursor ? cursor : undefined);
        if (requestId === generation.current) {
          setOrders(previous => append ? [...previous, ...result.orders.filter(order => !previous.some(existing => existing.id === order.id))] : result.orders);
          setCursor(result.nextCursor);
        }
      }
    } catch (error) { if (requestId === generation.current) await handleError(error); }
    finally { if (requestId === generation.current) { setLoading(false); loadingRef.current = false; } }
  }
  useEffect(() => { setOrders([]); setCursor(null); setError(null); setSuccess(null); void load(); return () => { generation.current++; }; }, [tab, status]);

  async function deliver(order: Order) {
    if (mutationLock.current) return;
    mutationLock.current = true; setBusy(order.id); setError(null);
    try {
      await api.markDelivered(order.id, await auth.token());
      setOrders(previous => previous.filter(item => item.id !== order.id));
      setSuccess(`Order ${order.id.slice(0, 8)} marked delivered.`);
    } catch (error) { await handleError(error); }
    finally { setBusy(null); mutationLock.current = false; }
  }

  async function signOut() {
    if (mutationLock.current) return;
    try { await auth.signOut(); onSignOut(); } catch (error) { setError(messageOf(error)); }
  }

  return <View style={styles.flex}>
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={() => load()} tintColor={colors.green} />}>
      <View style={styles.between}><View style={styles.grow}><Text style={styles.eyebrow}>STORE MANAGEMENT</Text><Text style={styles.title}>The workspace</Text></View><IconButton icon={LogOut} label="Sign out" disabled={!!busy} onPress={signOut} /></View>
      <Segmented<'orders' | 'products'> value={tab} onChange={setTab} options={[{ value: 'orders', label: 'Orders' }, { value: 'products', label: 'Products' }]} />
      <Notice text={success} success /><Notice text={error} />
      {tab === 'orders' ? <>
        <Segmented<'pending' | 'delivered'> value={status} onChange={setStatus} options={[{ value: 'pending', label: 'Pending' }, { value: 'delivered', label: 'Delivered' }]} />
        <View style={styles.between}><Text style={styles.muted}>{orders.length} {status} {orders.length === 1 ? 'order' : 'orders'} loaded</Text><IconButton icon={RefreshCw} label="Refresh orders" disabled={loading} onPress={() => load()} /></View>
        {!loading && !error && !orders.length && <Empty icon={ClipboardList} title={status === 'pending' ? 'All caught up.' : 'No deliveries yet.'} detail={status === 'pending' ? 'New orders will appear here.' : 'Completed orders will appear here.'} />}
        {orders.map(order => <View key={order.id} style={local.card}>
          <View style={styles.between}><Text style={styles.badge}>{order.status.toUpperCase()}</Text><Text style={styles.tiny}>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text></View>
          <Text style={styles.subheading}>{order.customer.name}</Text><Text selectable style={styles.tiny}>REF {order.id}</Text>
          <View style={styles.row}><Truck size={16} color={colors.muted} /><Text style={[styles.body, styles.grow]}>{order.customer.village}, {order.customer.mandal}</Text></View>
          <View style={styles.between}><Text selectable style={styles.body}>{order.customer.mobile}</Text><IconButton icon={Phone} label={`Call ${order.customer.name}`} onPress={() => {
            const mobile = order.customer.mobile;
            if (/^[6-9][0-9]{9}$/.test(mobile)) void Linking.openURL(`tel:+91${mobile}`).catch(() => setError('No phone app is available on this device.'));
          }} /></View>
          <View style={styles.divider} />
          {order.items.map((item, index) => <View key={`${item.productId}-${index}`} style={styles.between}><View style={styles.grow}><Text style={styles.body}>{item.name} x {item.quantity}</Text><Text style={styles.tiny}>{item.size} {item.sizeUnit} {item.packageLabel}</Text></View><Text style={styles.strong}>{item.lineTotalPaise === undefined ? '' : money(item.lineTotalPaise)}</Text></View>)}
          {order.totalPaise !== undefined && <View style={styles.between}><Text style={styles.strong}>Total</Text><Text style={styles.strong}>{money(order.totalPaise)}</Text></View>}
          {order.status === 'pending' ? <Button label="Mark delivered" icon={Check} loading={busy === order.id} disabled={!!busy} onPress={() => deliver(order)} /> : <Text style={styles.tiny}>Delivered {order.deliveredAt ? new Date(order.deliveredAt).toLocaleDateString('en-IN') : ''}</Text>}
        </View>)}
        {cursor && <Button label="Load more orders" secondary loading={loading} onPress={() => load(true)} />}
      </> : <>
        <View style={styles.between}><Text style={styles.muted}>{products.length} catalog products</Text><IconButton icon={RefreshCw} label="Refresh catalog" disabled={loading} onPress={() => load()} /></View>
        <Button label="Add product" icon={Plus} onPress={() => setEditing('new')} />
        {!loading && !products.length && !error && <Empty icon={Package} title="Start your catalog." detail="No products have been added yet." />}
        {products.map(product => <View key={product.id} style={local.card}>
          <View style={styles.between}><View style={styles.grow}><Text style={styles.badge}>{product.status.toUpperCase()}</Text><Text style={[styles.subheading, { marginTop: 8 }]}>{product.name}</Text></View><IconButton icon={Edit3} label={`Edit ${product.name}`} onPress={() => setEditing(product)} /></View>
          {!!product.description && <Text style={styles.muted}>{product.description}</Text>}
          <Text style={styles.body}>{product.size} {product.sizeUnit} / {product.packageLabel}</Text><Text style={styles.strong}>{money(product.pricePaise)}</Text><Text style={styles.tiny}>{product.stock ?? 0} in stock</Text>
          {!!product.images?.length && <View style={local.productThumbnails}>{product.images.map(image => <Image key={image.id} source={{ uri: image.url }} style={local.productThumbnail} accessibilityLabel={`${product.name} product image`} />)}</View>}
        </View>)}
      </>}
      {loading && <ActivityIndicator color={colors.green} style={{ margin: 16 }} />}
      {error && <Button label="Try again" secondary icon={RefreshCw} disabled={loading} onPress={() => load()} />}
    </ScrollView>
    {editing && <ProductEditor product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={product => {
      setProducts(previous => [...previous.filter(item => item.id !== product.id), product].sort((first, second) => first.name.localeCompare(second.name)));
      setEditing(null); setSuccess('Product saved. Refresh the shop to see catalog changes.');
    }} onExpired={async () => { await auth.signOut(); onSignOut(); }} />}
  </View>;
}

function ProductEditor({ product, onClose, onSaved, onExpired }: { product: Product | null; onClose(): void; onSaved(product: Product): void; onExpired(): void }) {
  const [name, setName] = useState(product?.name || '');
  const [description, setDescription] = useState(product?.description || '');
  const [packageLabel, setPackageLabel] = useState(product?.packageLabel || 'bag');
  const [size, setSize] = useState(product ? String(product.size) : '25');
  const [sizeUnit, setSizeUnit] = useState(product?.sizeUnit || 'kg');
  const [price, setPrice] = useState(product ? (product.pricePaise / 100).toFixed(2) : '');
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [images, setImages] = useState<ProductImageDraft[]>(() => (product?.images || []).map(image => ({ id: image.id, url: image.url, preview: image.url })));
  const [active, setActive] = useState(product?.status !== 'inactive');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);

  async function addImages() {
    const remaining = 2 - images.length;
    if (remaining <= 0) return;
    setError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.8,
        base64: true,
      });
      if (result.canceled) return;
      const selected: ProductImageDraft[] = result.assets.map(asset => {
        const contentType = asset.mimeType?.toLowerCase();
        if (!contentType || !['image/jpeg', 'image/png', 'image/webp'].includes(contentType) || !asset.base64) {
          throw new Error('Choose a JPEG, PNG, or WebP image.');
        }
        if (Math.ceil(asset.base64.length * 3 / 4) > 2 * 1024 * 1024) {
          throw new Error('Each product image must be no larger than 2 MB after compression.');
        }
        return { data: asset.base64, contentType, preview: asset.uri };
      });
      if (selected.length > remaining) throw new Error('A product can have up to two images.');
      setImages(previous => [...previous, ...selected]);
    } catch (error) { setError(messageOf(error)); }
  }

  async function save() {
    if (lock.current) return;
    const input: ProductInput = {
      name: name.trim(), description: description.trim(), packageLabel: packageLabel.trim(),
      size: Number(size), sizeUnit: sizeUnit.trim(), price: Number(price), stock: Number(stock),
      images: images.map(({ id, data, contentType }): ProductImageInput => id ? { id } : { data, contentType }),
      status: active ? 'active' : 'inactive',
    };
    const invalid = validateProduct(input);
    if (invalid) { setError(invalid); return; }
    lock.current = true; setBusy(true); setError(null);
    try { const result = await api.saveProduct(input, await auth.token(), product?.id); onSaved(result.product); }
    catch (error) {
      if ((error instanceof ApiError && error.status === 401) || /session has expired/i.test(messageOf(error))) onExpired();
      else setError(messageOf(error));
    } finally { setBusy(false); lock.current = false; }
  }

  return <Modal visible animationType="slide" onRequestClose={() => { if (!busy) onClose(); }}>
    <SafeAreaView style={styles.page}><KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <View style={styles.between}><Text style={styles.title}>{product ? 'Edit product' : 'Add product'}</Text><IconButton icon={X} label="Close product editor" disabled={busy} onPress={onClose} /></View>
        <Field label="Product name" value={name} onChangeText={setName} maxLength={100} editable={!busy} />
        <Field label="Description (optional)" value={description} onChangeText={setDescription} multiline maxLength={500} editable={!busy} />
        <Field label="Package label" placeholder="bag, bottle..." value={packageLabel} onChangeText={setPackageLabel} maxLength={30} editable={!busy} />
        <Field label="Package size" keyboardType="decimal-pad" value={size} onChangeText={setSize} editable={!busy} />
        <Field label="Size unit" placeholder="kg, L, ml..." value={sizeUnit} onChangeText={setSizeUnit} maxLength={20} editable={!busy} />
        <Field label="Price per package (INR)" placeholder="0.00" keyboardType="decimal-pad" value={price} onChangeText={setPrice} editable={!busy} />
        <Field label="Stock (packages)" placeholder="0" keyboardType="number-pad" value={stock} onChangeText={setStock} editable={!busy} />
        <View style={styles.row}><Text style={[styles.strong, styles.grow]}>Product images ({images.length}/2)</Text><Button label="Add images" secondary icon={ImagePlus} disabled={busy || images.length >= 2} onPress={addImages} /></View>
        {!!images.length && <View style={local.editorImages}>{images.map((image, index) => <View key={image.id || `${index}-${image.preview}`} style={local.editorImage}>
          <Image source={{ uri: image.preview }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={`Product image ${index + 1}`} />
          <View style={local.removeImage}><IconButton icon={X} label={`Remove image ${index + 1}`} disabled={busy} onPress={() => setImages(previous => previous.filter((_, itemIndex) => itemIndex !== index))} /></View>
        </View>)}</View>}
        <View style={styles.between}><View style={styles.grow}><Text style={styles.strong}>Available in shop</Text><Text style={styles.tiny}>{active ? 'Active' : 'Inactive'} / existing order history is preserved.</Text></View><Switch accessibilityLabel="Available in shop" value={active} onValueChange={setActive} disabled={busy} trackColor={{ false: colors.line, true: colors.green }} thumbColor={active ? colors.lime : colors.white} /></View>
        <Notice text={error} /><Button label="Save product" icon={Save} loading={busy} onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView></SafeAreaView>
  </Modal>;
}

interface ProductImageDraft extends ProductImageInput {
  url?: string;
  preview: string;
}

const local = StyleSheet.create({
  card: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 4, padding: 18, gap: 12 },
  editorImages: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  editorImage: { width: 104, height: 104, overflow: 'hidden', borderRadius: 4, backgroundColor: colors.pale },
  removeImage: { position: 'absolute', top: 4, right: 4, backgroundColor: colors.white, borderRadius: 4 },
  productThumbnails: { flexDirection: 'row', gap: 8 },
  productThumbnail: { width: 64, height: 64, borderRadius: 4 },
});
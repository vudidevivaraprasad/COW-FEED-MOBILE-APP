import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Image, ImageBackground, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ArrowLeft, ArrowRight, CheckCheck, CheckCircle2, Leaf, Minus, Plus, RefreshCw, ShoppingBag, Sprout, Truck } from 'lucide-react-native';
import { api, notifySavedOrder } from './api';
import type { Customer, Product, SavedOrder } from './models';
import { messageOf, money, normalizeCustomer, validateOrder } from './validation';
import { Button, colors, Empty, Field, IconButton, Notice, styles } from './ui';

const blankCustomer: Customer = { name: '', mobile: '', village: '', mandal: '' };

export function Shop({ active }: { active: boolean }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [checkout, setCheckout] = useState(false);
  const [customer, setCustomer] = useState<Customer>(blankCustomer);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [saved, setSaved] = useState<SavedOrder | null>(null);
  const [emailState, setEmailState] = useState<'sending' | 'sent' | 'failed'>('sending');
  const [warning, setWarning] = useState<string | null>(null);
  const submitLock = useRef(false);
  const scroll = useRef<ScrollView>(null);
  const { width: windowWidth } = useWindowDimensions();
  const selected = products.filter(product => (quantities[product.id] || 0) > 0);
  const count = selected.reduce((total, product) => total + quantities[product.id], 0);
  const total = selected.reduce((sum, product) => sum + product.pricePaise * quantities[product.id], 0);

  async function loadProducts() {
    setLoading(true); setCatalogError(null);
    try {
      const { products: catalog } = await api.listProducts();
      setProducts(catalog.map(product => ({ ...product, stock: product.stock ?? 0, images: product.images ?? [] })));
      setQuantities(previous => Object.fromEntries(catalog.map(product => [product.id, previous[product.id] || 0])));
    } catch (error) { setCatalogError(messageOf(error)); }
    finally { setLoading(false); }
  }
  useEffect(() => { void loadProducts(); }, []);
  useEffect(() => {
    if (!active || !checkout) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!sending && !saved) setCheckout(false);
      if (saved && !sending) { setCheckout(false); setSaved(null); }
      return true;
    });
    return () => subscription.remove();
  }, [active, checkout, saved, sending]);

  function change(product: Product, delta: number) {
    setQuantities(previous => ({ ...previous, [product.id]: Math.max(0, Math.min(999, product.stock ?? 0, (previous[product.id] || 0) + delta)) }));
  }

  async function submit() {
    if (submitLock.current || saved) return;
    const items = selected.map(product => ({ productId: product.id, quantity: quantities[product.id] }));
    const normalized = normalizeCustomer(customer);
    const invalid = validateOrder(normalized, items);
    if (invalid) { setError(invalid); return; }
    submitLock.current = true; setSending(true); setError(null); setWarning(null);
    try {
      const order = await api.placeOrder(normalized, items);
      setSaved(order); setQuantities({}); setEmailState('sending');
      scroll.current?.scrollTo({ y: 0, animated: true });
      const notificationWarning = await notifySavedOrder(order.id);
      setWarning(notificationWarning); setEmailState(notificationWarning ? 'failed' : 'sent');
    } catch (error) { setError(messageOf(error)); }
    finally { setSending(false); submitLock.current = false; }
  }

  function finish() {
    setSaved(null); setCheckout(false); setCustomer(blankCustomer); setError(null); setWarning(null);
    void loadProducts();
  }

  return <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
    <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}
      refreshControl={!checkout ? <RefreshControl refreshing={loading} onRefresh={loadProducts} tintColor={colors.green} /> : undefined}>
      {!checkout ? <>
        <ImageBackground source={require('../cow.jpg')} resizeMode="cover" style={local.photo} accessibilityLabel="Cattle in a green pasture" accessible>
          <View style={local.photoCaption}><Leaf size={14} color={colors.white} /><Text style={local.photoText}>GOOD CARE, EVERY DAY.</Text></View>
        </ImageBackground>
        <View style={local.intro}><View style={local.introInner}>
          <Text style={[styles.eyebrow, { color: colors.lime }]}>FOR THE HERD YOU CARE FOR</Text>
          <Text style={local.heroTitle}>Field & Herd<Text style={{ color: colors.lime }}>.</Text></Text>
          <Text style={local.heroCopy}>Everyday essentials for a healthier herd.</Text>
        </View></View>
        <View style={local.benefit}><Truck size={18} color={colors.green} /><Text style={styles.tiny}>FEED & FARM ESSENTIALS</Text><Text style={styles.tiny}>/</Text><Text style={styles.tiny}>VILLAGE DELIVERY</Text></View>
        <View style={styles.content}>
          <View style={styles.between}><View style={styles.grow}><Text style={styles.eyebrow}>01 / THE ESSENTIALS</Text><Text style={styles.title}>The farm shop</Text></View><IconButton icon={RefreshCw} label="Refresh products" onPress={loadProducts} disabled={loading} /></View>
          {catalogError && <><Notice text={catalogError} /><Button label="Try again" secondary icon={RefreshCw} onPress={loadProducts} /></>}
          {loading && !products.length && <ActivityIndicator color={colors.green} style={{ padding: 30 }} />}
          {!loading && !catalogError && !products.length && <Empty icon={ShoppingBag} title="Products coming soon" detail="The catalog is being prepared. Please check back soon." />}
          {products.map((product, index) => {
            const Icon = index % 2 ? Leaf : Sprout;
            return <View key={product.id} style={local.product}>
              {product.images?.length ? <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={local.productGallery} accessibilityLabel={`${product.name} product images`}>
                {product.images.map((image, imageIndex) => <Image key={image.id} source={{ uri: image.url }} style={{ width: Math.min(windowWidth - 80, 840), height: 190 }} resizeMode="cover" accessibilityLabel={`${product.name} image ${imageIndex + 1}`} />)}
              </ScrollView> : <View style={[local.productArt, { backgroundColor: ['#e5eacb', '#e7d8c8', '#dce5da'][index % 3] }]}>
                <Icon size={40} strokeWidth={1.2} color={colors.green} /><Text style={local.artLabel}>FIELD & HERD</Text>
              </View>}
              <View style={local.productInfo}>
                <Text style={styles.eyebrow}>{product.size} {product.sizeUnit} / {product.packageLabel}</Text>
                <Text style={styles.subheading}>{product.name}</Text>
                {!!product.description && <Text style={styles.muted}>{product.description}</Text>}
                <Text style={styles.strong}>{money(product.pricePaise)} <Text style={styles.tiny}>/ {product.packageLabel}</Text></Text>
                <Text style={styles.tiny}>{product.stock ?? 0} in stock</Text>
                <View style={local.quantityRow}><Text style={styles.tiny}>QUANTITY</Text><View style={local.stepper}>
                  <IconButton icon={Minus} label={`Remove one ${product.name}`} disabled={!quantities[product.id]} onPress={() => change(product, -1)} />
                  <Text accessibilityLabel={`${product.name} quantity`} style={local.quantity}>{quantities[product.id] || 0}</Text>
                  <IconButton icon={Plus} label={`Add one ${product.name}`} disabled={quantities[product.id] >= 999 || quantities[product.id] >= (product.stock ?? 0)} onPress={() => change(product, 1)} />
                </View></View>
              </View>
            </View>;
          })}
          <Text style={[styles.tiny, { textAlign: 'center', paddingVertical: 12 }]}>FIELD & HERD / GOOD CARE, EVERY DAY.</Text>
        </View>
      </> : <View style={styles.content}>
        {!saved && <View style={styles.row}><IconButton icon={ArrowLeft} label="Back to products" disabled={sending} onPress={() => { setCheckout(false); setError(null); }} /><Text style={styles.eyebrow}>02 / DELIVERY DETAILS</Text></View>}
        {saved ? <>
          <CheckCircle2 size={48} color={colors.green} strokeWidth={1.3} />
          <Text style={styles.title}>Your order is in.</Text>
          <Text style={styles.body}>Thank you, {customer.name.trim()}. Your order has been saved.</Text>
          <View style={local.receipt}><Text style={styles.eyebrow}>ORDER REFERENCE</Text><Text selectable style={local.reference}>{saved.id}</Text><View style={styles.divider} />
            {saved.items.map(item => <View key={item.productId} style={styles.between}><Text style={[styles.body, styles.grow]}>{item.name} x {item.quantity}</Text><Text style={styles.strong}>{item.lineTotalPaise !== undefined ? money(item.lineTotalPaise) : ''}</Text></View>)}
            <View style={styles.divider} /><View style={styles.between}><Text style={styles.strong}>Order total</Text><Text style={styles.subheading}>{money(saved.totalPaise)}</Text></View>
          </View>
          <Text style={styles.muted}>{customer.village}, {customer.mandal} / {customer.mobile}</Text>
          {emailState === 'sending' && <View style={styles.row}><ActivityIndicator color={colors.green} /><Text style={styles.muted}>Notifying the store...</Text></View>}
          {emailState === 'sent' && <Notice text="The store has been notified." success />}
          <Notice text={warning} />
          <Button label="Continue shopping" icon={ArrowRight} disabled={sending} onPress={finish} />
        </> : <>
          <Text style={styles.title}>Let's get your order to you.</Text>
          <View style={local.summary}>
            {selected.map(product => <View style={styles.between} key={product.id}><Text style={[styles.body, styles.grow]}>{product.name} x {quantities[product.id]}</Text><Text style={styles.strong}>{money(product.pricePaise * quantities[product.id])}</Text></View>)}
            <View style={styles.divider} /><View style={styles.between}><Text style={styles.strong}>Estimated total</Text><Text style={styles.subheading}>{money(total)}</Text></View>
            <Text style={styles.tiny}>Final prices are confirmed by the store when your order is saved.</Text>
          </View>
          <Field label="Full name" placeholder="Enter your name" autoComplete="name" maxLength={100} value={customer.name} editable={!sending} onChangeText={name => setCustomer(previous => ({ ...previous, name }))} />
          <Field label="Mobile number" placeholder="10-digit mobile number" autoComplete="tel" keyboardType="phone-pad" maxLength={10} value={customer.mobile} editable={!sending} onChangeText={mobile => setCustomer(previous => ({ ...previous, mobile: mobile.replace(/[^0-9]/g, '') }))} />
          <Field label="Village" placeholder="Enter your village" maxLength={100} value={customer.village} editable={!sending} onChangeText={village => setCustomer(previous => ({ ...previous, village }))} />
          <Field label="Mandal" placeholder="Enter your mandal" maxLength={100} value={customer.mandal} editable={!sending} onChangeText={mandal => setCustomer(previous => ({ ...previous, mandal }))} />
          <Notice text={error} />
          <Button label={sending ? 'Placing order...' : 'Place your order'} loading={sending} disabled={!selected.length} onPress={submit} />
          <Text style={styles.tiny}>Your contact and order details are used to fulfil your order and sent to the store through its email provider. No payment is collected in the app.</Text>
        </>}
      </View>}
    </ScrollView>
    {!checkout && count > 0 && <View style={local.cartBar}><View style={styles.between}><View style={styles.grow}><Text style={styles.tiny}>{count} {count === 1 ? 'PACKAGE' : 'PACKAGES'}</Text><Text style={styles.subheading}>{money(total)}</Text></View><View style={{ flex: 1.4 }}><Button label="Review order" icon={CheckCheck} disabled={loading || !!catalogError} onPress={() => { setCheckout(true); scroll.current?.scrollTo({ y: 0, animated: false }); }} /></View></View></View>}
  </KeyboardAvoidingView>;
}

const local = StyleSheet.create({
  photo: { height: 190, justifyContent: 'flex-end' },
  photoCaption: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 14, backgroundColor: colors.green, alignSelf: 'flex-end', margin: 14 },
  photoText: { fontFamily: 'DMSans_700Bold', color: colors.white, fontSize: 9 },
  intro: { backgroundColor: colors.green },
  introInner: { paddingHorizontal: 24, paddingVertical: 23, gap: 6, width: '100%', maxWidth: 840, alignSelf: 'center' },
  heroTitle: { fontFamily: 'DMSerifDisplay_400Regular', fontSize: 39, lineHeight: 48, color: colors.white },
  heroCopy: { fontFamily: 'DMSans_400Regular', fontSize: 13, lineHeight: 21, color: '#c8d8ca' },
  benefit: { paddingVertical: 13, paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 9, justifyContent: 'center', alignItems: 'center', borderBottomWidth: 1, borderColor: colors.line },
  product: { flexDirection: 'column', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 4, overflow: 'hidden' },
  productArt: { height: 145, width: '100%', alignItems: 'center', justifyContent: 'center', padding: 8, gap: 14 },
  productGallery: { width: '100%', height: 190, backgroundColor: colors.pale },
  artLabel: { fontFamily: 'DMSans_700Bold', fontSize: 7, color: colors.green, textAlign: 'center' },
  productInfo: { flex: 1, minWidth: 0, padding: 16, gap: 7 },
  quantityRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 5 },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  quantity: { width: 38, textAlign: 'center', color: colors.ink, fontFamily: 'DMSans_700Bold', fontSize: 14 },
  cartBar: { borderTopWidth: 1, borderColor: colors.line, backgroundColor: colors.white, padding: 16, width: '100%', maxWidth: 840, alignSelf: 'center' },
  summary: { backgroundColor: '#edf2e8', padding: 16, gap: 13, borderLeftWidth: 3, borderColor: colors.green },
  receipt: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, padding: 18, gap: 16, borderRadius: 4 },
  reference: { fontFamily: 'DMSans_700Bold', fontSize: 16, lineHeight: 25, color: colors.green },
});
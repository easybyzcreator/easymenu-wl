import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { 
  collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, setDoc, 
  query, orderBy 
} from 'firebase/firestore';
import { Product, Order, Settings, Category } from '../types';
import { 
  Settings as SettingsIcon, Package, History, LogOut, Plus, Trash2, Edit2, 
  Save, X, Copy, CheckCircle2, Loader2, Layers, Image as ImageIcon,
  ArrowUp, ArrowDown, MessageCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Admin() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [activeTab, setActiveTab] = useState<'settings' | 'menu' | 'orders' | 'categories'>('orders');
  
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  const [settings, setSettings] = useState<Settings>({
    logo: 'https://i.ibb.co/391c12Hc/patitour-2026-03-27-T234742-847.png',
    primaryColor: '#865d39',
    whatsappNumber: '55',
    slug: 'easy-menu',
    brandName: 'Easy Menu'
  });

  const [isEditingProduct, setIsEditingProduct] = useState<Product | null>(null);
  const [newProduct, setNewProduct] = useState<Omit<Product, 'id'>>({
    title: '',
    description: '',
    price: 0,
    image: '',
    categoryId: ''
  });
  const [priceInput, setPriceInput] = useState('');

  const [isEditingCategory, setIsEditingCategory] = useState<Category | null>(null);
  const [newCategory, setNewCategory] = useState({ title: '', order: 0 });

  const [copied, setCopied] = useState(false);
  const [orderSearch, setOrderSearch] = useState('');
  const [isEditingOrder, setIsEditingOrder] = useState<Order | null>(null);
  const [editOrderForm, setEditOrderForm] = useState<Partial<Order>>({});
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const slugify = (text: string) => {
    return text
      .toString()
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-');
  };

  const handleBrandNameChange = (name: string) => {
    setSettings(prev => ({
      ...prev,
      brandName: name,
      slug: slugify(name)
    }));
  };

  useEffect(() => {
    const unsubSettings = onSnapshot(doc(db, 'configuracoes', 'geral'), (docSnap) => {
      if (docSnap.exists()) {
        setSettings(docSnap.data() as Settings);
      }
    });
    return () => unsubSettings();
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    setLoading(true);

    const unsubProducts = onSnapshot(query(collection(db, 'produtos'), orderBy('title')), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)));
      setLoading(false);
    });

    const unsubCategories = onSnapshot(query(collection(db, 'categorias'), orderBy('order', 'asc')), (snapshot) => {
      setCategories(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category)));
    });

    const unsubOrders = onSnapshot(query(collection(db, 'pedidos'), orderBy('createdAt', 'desc')), (snapshot) => {
      setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)));
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubOrders();
    };
  }, [isLoggedIn]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const correctPassword = settings?.adminPassword || 'admin123';
    if (password === correctPassword) {
      setIsLoggedIn(true);
    } else {
      alert('Senha incorreta!');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, callback: (base64: string) => void) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        callback(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const saveSettings = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      // Timeout after 10 seconds to prevent "stuck" state
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Timeout')), 10000)
      );
      
      await Promise.race([
        setDoc(doc(db, 'configuracoes', 'geral'), settings),
        timeoutPromise
      ]);
      
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Erro ao salvar configurações:', err);
      alert('Erro ao salvar configurações. Verifique sua conexão.');
    } finally {
      // Small delay to ensure the user sees the transition
      setTimeout(() => setIsSaving(false), 500);
    }
  };

  const handlePriceChange = (value: string) => {
    // Remove non-digits
    const digits = value.replace(/\D/g, '');
    if (!digits) {
      setPriceInput('0,00');
      setNewProduct(prev => ({ ...prev, price: 0 }));
      return;
    }
    
    // Format as currency (e.g., 123 -> 1,23)
    const numericValue = parseInt(digits) / 100;
    const formatted = numericValue.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    
    setPriceInput(formatted);
    setNewProduct(prev => ({ ...prev, price: numericValue }));
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingProduct) {
        await updateDoc(doc(db, 'produtos', isEditingProduct.id), newProduct);
        setIsEditingProduct(null);
      } else {
        await addDoc(collection(db, 'produtos'), newProduct);
      }
      setNewProduct({ title: '', description: '', price: 0, image: '', categoryId: '' });
      setPriceInput('');
    } catch (err) {
      alert('Erro ao salvar produto.');
    }
  };

  const moveCategory = async (id: string, direction: 'up' | 'down') => {
    const index = categories.findIndex(c => c.id === id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === categories.length - 1) return;

    const otherIndex = direction === 'up' ? index - 1 : index + 1;
    const current = categories[index];
    const other = categories[otherIndex];

    // Swap orders
    // Ensure both have an order value
    const currentOrder = current.order ?? index;
    const otherOrder = other.order ?? otherIndex;

    // To avoid conflicts if they have the same order, we swap them explicitly
    // If they are the same, we force a difference
    let newCurrentOrder = otherOrder;
    let newOtherOrder = currentOrder;

    if (newCurrentOrder === newOtherOrder) {
      if (direction === 'up') {
        newCurrentOrder = newOtherOrder - 1;
      } else {
        newCurrentOrder = newOtherOrder + 1;
      }
    }

    await updateDoc(doc(db, 'categorias', current.id), { order: newCurrentOrder });
    await updateDoc(doc(db, 'categorias', other.id), { order: newOtherOrder });
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (isEditingCategory) {
        await updateDoc(doc(db, 'categorias', isEditingCategory.id), { title: newCategory.title });
        setIsEditingCategory(null);
      } else {
        // Find max order
        const maxOrder = categories.reduce((max, c) => Math.max(max, c.order || 0), 0);
        await addDoc(collection(db, 'categorias'), {
          title: newCategory.title,
          order: maxOrder + 1
        });
      }
      setNewCategory({ title: '', order: 0 });
    } catch (err) {
      alert('Erro ao salvar categoria.');
    }
  };

  const deleteProduct = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Produto',
      message: 'Deseja realmente excluir este produto? Esta ação não pode ser desfeita.',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'produtos', id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          alert('Erro ao excluir produto.');
        }
      }
    });
  };

  const deleteCategory = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Categoria',
      message: 'Deseja realmente excluir esta categoria? Todos os produtos vinculados a ela ficarão sem categoria.',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'categorias', id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          alert('Erro ao excluir categoria.');
        }
      }
    });
  };

  const deleteOrder = async (id: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Excluir Pedido',
      message: 'Deseja realmente excluir este pedido do histórico?',
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'pedidos', id));
          setConfirmModal(prev => ({ ...prev, isOpen: false }));
        } catch (err) {
          alert('Erro ao excluir pedido.');
        }
      }
    });
  };

  const handleEditOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEditingOrder) return;
    try {
      await updateDoc(doc(db, 'pedidos', isEditingOrder.id), editOrderForm);
      setIsEditingOrder(null);
    } catch (err) {
      alert('Erro ao atualizar pedido.');
    }
  };

  const copyLink = () => {
    const url = `${window.location.origin}/?slug=${settings?.slug || 'easy-menu'}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isLoggedIn) {
    return (
      <div className="flex-grow flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass p-8 rounded-3xl w-full max-w-md shadow-2xl"
        >
          <div className="flex flex-col items-center mb-8">
            <div className="h-24 w-24 flex items-center justify-center mb-4 rounded-full overflow-hidden border-2 border-white shadow-md bg-white">
              <img src={settings?.logo} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-gray-800">Painel adm - Easy menu</h1>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input 
              type="password" 
              placeholder="Senha de acesso"
              className="w-full p-4 rounded-xl border border-gray-300 focus:ring-2 outline-none"
              style={{ '--tw-ring-color': settings?.primaryColor || '#865d39' } as any}
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
            <button 
              type="submit"
              className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-lg"
              style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
            >
              Entrar
            </button>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-grow flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 glass border-r border-white/20 p-6 flex flex-col gap-8">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 flex items-center justify-center rounded-full overflow-hidden border border-white/50 bg-white shadow-sm">
            <img src={settings?.logo} alt="Logo" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
          </div>
          <span className="font-serif font-bold text-lg">{settings?.brandName || 'Easy Menu'}</span>
        </div>
        
        <nav className="flex flex-col gap-2">
          <button 
            onClick={() => setActiveTab('orders')}
            className={cn(
              "flex items-center gap-3 p-3 rounded-xl transition-all",
              activeTab === 'orders' ? "text-white shadow-lg" : "hover:bg-white/30"
            )}
            style={activeTab === 'orders' ? { backgroundColor: settings?.primaryColor || '#865d39' } : {}}
          >
            <History size={20} /> Histórico de Pedidos
          </button>
          <button 
            onClick={() => setActiveTab('categories')}
            className={cn(
              "flex items-center gap-3 p-3 rounded-xl transition-all",
              activeTab === 'categories' ? "text-white shadow-lg" : "hover:bg-white/30"
            )}
            style={activeTab === 'categories' ? { backgroundColor: settings?.primaryColor || '#865d39' } : {}}
          >
            <Layers size={20} /> Categorias
          </button>
          <button 
            onClick={() => setActiveTab('menu')}
            className={cn(
              "flex items-center gap-3 p-3 rounded-xl transition-all",
              activeTab === 'menu' ? "text-white shadow-lg" : "hover:bg-white/30"
            )}
            style={activeTab === 'menu' ? { backgroundColor: settings?.primaryColor || '#865d39' } : {}}
          >
            <Package size={20} /> Gerenciar Cardápio
          </button>
          <button 
            onClick={() => setActiveTab('settings')}
            className={cn(
              "flex items-center gap-3 p-3 rounded-xl transition-all",
              activeTab === 'settings' ? "text-white shadow-lg" : "hover:bg-white/30"
            )}
            style={activeTab === 'settings' ? { backgroundColor: settings?.primaryColor || '#865d39' } : {}}
          >
            <SettingsIcon size={20} /> Configurações
          </button>
        </nav>

        <button 
          onClick={() => setIsLoggedIn(false)}
          className="mt-auto flex items-center gap-3 p-3 rounded-xl hover:bg-red-50 text-red-600 transition-all font-bold"
        >
          <LogOut size={20} /> Sair
        </button>
      </div>

      {/* Content */}
      <main className="flex-grow p-6 md:p-10 overflow-y-auto">
        {activeTab === 'settings' && (
          <div className="max-w-3xl space-y-8">
            <h2 className="text-3xl font-serif font-bold">Configure seu app</h2>
            
            <div className="glass p-6 rounded-2xl space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase text-gray-500">faça o upload do seu logo</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-white p-1 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                      <img src={settings?.logo} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <input 
                        type="file" 
                        id="logo-upload"
                        accept="image/*"
                        onChange={e => handleFileChange(e, (b64) => setSettings({...settings, logo: b64}))}
                        className="hidden"
                      />
                      <div className="flex gap-2">
                        <label 
                          htmlFor="logo-upload"
                          className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold cursor-pointer hover:bg-gray-50 transition-colors"
                        >
                          Selecionar Imagem
                        </label>
                        <button
                          type="button"
                          onClick={() => setSettings({...settings, logo: 'https://i.ibb.co/391c12Hc/patitour-2026-03-27-T234742-847.png'})}
                          className="px-4 py-2 bg-red-50 text-red-600 border border-red-100 rounded-lg text-xs font-bold hover:bg-red-100 transition-colors"
                        >
                          Remover Logo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase text-gray-500">Cor Primária</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="color" 
                      value={settings?.primaryColor || '#865d39'}
                      onChange={e => setSettings({...settings, primaryColor: e.target.value})}
                      className="w-20 h-20 p-1 rounded-xl cursor-pointer"
                    />
                    <span className="font-mono font-bold">{settings?.primaryColor}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase text-gray-500">Nome da Marca</label>
                  <input 
                    type="text" 
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={settings?.brandName || ''}
                    onChange={e => handleBrandNameChange(e.target.value)}
                    placeholder="Ex: Easy Menu"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase text-gray-500">Slug da Loja (URL)</label>
                  <input 
                    type="text" 
                    className="w-full p-3 rounded-xl border border-gray-300 bg-gray-50"
                    value={settings?.slug || ''}
                    onChange={e => setSettings({...settings, slug: slugify(e.target.value)})}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase text-gray-500">WhatsApp (com DDD)</label>
                  <input 
                    type="text" 
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={settings?.whatsappNumber || ''}
                    onChange={e => setSettings({...settings, whatsappNumber: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold uppercase text-gray-500">Senha do Painel Adm</label>
                  <input 
                    type="text" 
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={settings?.adminPassword || ''}
                    onChange={e => setSettings({...settings, adminPassword: e.target.value})}
                    placeholder="admin123"
                  />
                </div>
              </div>

              {/* Share Link Box */}
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 space-y-4">
                <div className="space-y-1">
                  <h3 className="text-2xl font-serif text-[#2d4a22] font-medium">Seu Cardápio Digital está Online!</h3>
                  <p className="text-gray-400 text-sm">Compartilhe o link abaixo com seus clientes:</p>
                </div>
                
                <div className="flex flex-col md:flex-row items-center gap-4">
                  <div className="flex-grow w-full bg-[#f4f7f4] p-4 rounded-2xl font-mono text-sm text-[#2d4a22] break-all border border-[#e8eee8]">
                    {`${window.location.origin}/?slug=${settings?.slug || 'easy-menu'}`}
                  </div>
                  <button 
                    onClick={copyLink}
                    className="whitespace-nowrap font-bold text-[#d4af37] hover:text-[#b8962e] transition-colors uppercase tracking-wider text-sm p-2"
                  >
                    {copied ? 'COPIADO!' : 'COPIAR LINK'}
                  </button>
                </div>
              </div>

              <div className="flex gap-4 pt-4 items-center">
                <button 
                  onClick={saveSettings}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-8 py-3 rounded-xl text-white font-bold shadow-lg disabled:opacity-50"
                  style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
                >
                  {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                  Salvar Alterações
                </button>
                <AnimatePresence>
                  {saveSuccess && (
                    <motion.span 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-green-600 font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 size={16} /> Salvo com sucesso!
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'categories' && (
          <div className="max-w-4xl space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">Gerenciar Categorias</h2>
              <button 
                onClick={() => {
                  setIsEditingCategory(null);
                  setNewCategory({ title: '' });
                }}
                className="flex items-center gap-2 px-6 py-2 rounded-xl text-white font-bold shadow-lg"
                style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
              >
                <Plus size={20} /> Nova Categoria
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="glass p-6 rounded-2xl space-y-4 h-fit">
                <h3 className="text-xl font-serif font-bold">
                  {isEditingCategory ? 'Editar Categoria' : 'Adicionar Categoria'}
                </h3>
                <form onSubmit={handleAddCategory} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Título da Categoria</label>
                    <input 
                      required
                      type="text" 
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={newCategory.title}
                      onChange={e => setNewCategory({ ...newCategory, title: e.target.value, order: newCategory.order })}
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button 
                      type="submit"
                      className="flex-grow py-3 rounded-xl text-white font-bold shadow-lg"
                      style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
                    >
                      {isEditingCategory ? 'Salvar Alterações' : 'Adicionar Categoria'}
                    </button>
                    {isEditingCategory && (
                      <button 
                        type="button"
                        onClick={() => setIsEditingCategory(null)}
                        className="p-3 rounded-xl bg-gray-200 text-gray-600"
                      >
                        <X size={20} />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              <div className="space-y-4">
                {categories?.length > 0 ? (
                  categories.map((category, index) => (
                    <div key={category.id} className="glass p-4 rounded-xl flex gap-4 items-center">
                      <div className="flex-grow">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-full bg-white/50 flex items-center justify-center text-[10px] font-bold border border-white/20">
                            {index + 1}
                          </span>
                          <h4 className="font-bold">{category.title}</h4>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <div className="flex flex-col gap-1 mr-2">
                          <button 
                            disabled={index === 0}
                            onClick={() => moveCategory(category.id, 'up')}
                            className="p-1 rounded bg-white/50 text-gray-600 disabled:opacity-30"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button 
                            disabled={index === categories.length - 1}
                            onClick={() => moveCategory(category.id, 'down')}
                            className="p-1 rounded bg-white/50 text-gray-600 disabled:opacity-30"
                          >
                            <ArrowDown size={14} />
                          </button>
                        </div>
                        <button 
                          onClick={() => {
                            setIsEditingCategory(category);
                            setNewCategory({ title: category.title, order: category.order || 0 });
                          }}
                          className="p-2 rounded-lg bg-blue-50 text-blue-600"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => deleteCategory(category.id)}
                          className="p-2 rounded-lg bg-red-50 text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="glass p-12 rounded-2xl text-center text-gray-500">
                    Nenhuma categoria cadastrada.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="max-w-4xl space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-serif font-bold">Gerenciar Cardápio</h2>
              <button 
                onClick={() => {
                  setIsEditingProduct(null);
                  setNewProduct({ title: '', description: '', price: 0, image: '', categoryId: '' });
                  setPriceInput('');
                }}
                className="flex items-center gap-2 px-6 py-2 rounded-xl text-white font-bold shadow-lg"
                style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
              >
                <Plus size={20} /> Novo Produto
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Form */}
              <div className="glass p-6 rounded-2xl space-y-4 h-fit">
                <h3 className="text-xl font-serif font-bold">
                  {isEditingProduct ? 'Editar Produto' : 'Adicionar Produto'}
                </h3>
                <form onSubmit={handleAddProduct} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Título</label>
                    <input 
                      required
                      type="text" 
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={newProduct.title}
                      onChange={e => setNewProduct({...newProduct, title: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Categoria</label>
                    <select 
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={newProduct.categoryId}
                      onChange={e => setNewProduct({...newProduct, categoryId: e.target.value})}
                    >
                      <option value="">Sem Categoria</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Descrição</label>
                    <textarea 
                      required
                      rows={3}
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={newProduct.description}
                      onChange={e => setNewProduct({...newProduct, description: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Preço (R$)</label>
                    <input 
                      required
                      type="text" 
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={priceInput}
                      onChange={e => handlePriceChange(e.target.value)}
                      placeholder="0,00"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Imagem</label>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-20 rounded-xl bg-white/50 border border-gray-200 flex items-center justify-center overflow-hidden shadow-sm">
                          {newProduct.image ? (
                            <img src={newProduct.image} alt="Preview" className="w-full h-full object-cover" />
                          ) : (
                            <ImageIcon className="text-gray-400" />
                          )}
                        </div>
                        <div className="flex flex-col gap-1">
                          <input 
                            type="file" 
                            id="product-image-upload"
                            accept="image/*"
                            onChange={e => handleFileChange(e, (b64) => setNewProduct({...newProduct, image: b64}))}
                            className="hidden"
                          />
                          <label 
                            htmlFor="product-image-upload"
                            className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-bold cursor-pointer hover:bg-gray-50 transition-colors"
                          >
                            Selecionar Imagem
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button 
                      type="submit"
                      className="flex-grow py-3 rounded-xl text-white font-bold shadow-lg"
                      style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
                    >
                      {isEditingProduct ? 'Salvar Alterações' : 'Adicionar ao Cardápio'}
                    </button>
                    {isEditingProduct && (
                      <button 
                        type="button"
                        onClick={() => setIsEditingProduct(null)}
                        className="p-3 rounded-xl bg-gray-200 text-gray-600"
                      >
                        <X size={20} />
                      </button>
                    )}
                  </div>
                </form>
              </div>

              {/* List */}
              <div className="space-y-4">
                {loading ? (
                  <div className="flex flex-col items-center justify-center p-12 text-gray-500 gap-2">
                    <Loader2 className="animate-spin" />
                    <span>Carregando cardápio...</span>
                  </div>
                ) : products?.length > 0 ? (
                  products.map(product => (
                    <div key={product.id} className="glass p-4 rounded-xl flex gap-4 items-center">
                      <img src={product?.image} alt={product?.title} className="w-16 h-16 rounded-lg object-cover" />
                      <div className="flex-grow">
                        <h4 className="font-bold">{product?.title}</h4>
                        <p className="text-xs text-gray-500 mb-1">
                          {categories.find(c => c.id === product.categoryId)?.title || 'Sem Categoria'}
                        </p>
                        <p className="text-sm font-bold" style={{ color: settings?.primaryColor }}>
                          R$ {product?.price?.toFixed(2).replace('.', ',')}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => {
                            setIsEditingProduct(product);
                            setNewProduct({
                              title: product.title,
                              description: product.description,
                              price: product.price,
                              image: product.image,
                              categoryId: product.categoryId || ''
                            });
                            setPriceInput(product.price.toFixed(2).replace('.', ','));
                          }}
                          className="p-2 rounded-lg bg-blue-50 text-blue-600"
                        >
                          <Edit2 size={18} />
                        </button>
                        <button 
                          onClick={() => deleteProduct(product.id)}
                          className="p-2 rounded-lg bg-red-50 text-red-600"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="glass p-12 rounded-2xl text-center text-gray-500">
                    Nenhum produto cadastrado.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="max-w-5xl space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h2 className="text-3xl font-serif font-bold">Histórico de Pedidos</h2>
              <div className="relative w-full md:w-72">
                <input 
                  type="text" 
                  placeholder="Buscar cliente pelo nome..." 
                  className="w-full p-3 pl-10 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                  style={{ '--tw-ring-color': settings?.primaryColor || '#865d39' } as any}
                  value={orderSearch}
                  onChange={e => setOrderSearch(e.target.value)}
                />
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                  <Package size={18} />
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center p-12 text-gray-500 gap-2">
                  <Loader2 className="animate-spin" />
                  <span>Carregando pedidos...</span>
                </div>
              ) : orders?.length > 0 ? (
                orders
                  .filter(order => order.customerName.toLowerCase().includes(orderSearch.toLowerCase()))
                  .map(order => (
                  <div key={order.id} className="glass p-6 rounded-2xl shadow-sm space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/20 pb-4">
                      <div>
                        <h3 className="text-xl font-bold">{order?.customerName}</h3>
                        <p className="text-sm text-gray-500">
                          {order?.createdAt?.toDate ? order.createdAt.toDate().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : 'Data indisponível'}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-xs font-bold uppercase text-gray-400">Total</p>
                          <p className="text-xl font-bold" style={{ color: settings?.primaryColor || '#865d39' }}>
                            R$ {order?.total?.toFixed(2).replace('.', ',')}
                          </p>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button 
                            onClick={() => {
                              setIsEditingOrder(order);
                              setEditOrderForm({
                                customerName: order.customerName,
                                phone: order.phone,
                                address: order.address,
                                birthday: order.birthday,
                                email: order.email,
                                observation: order.observation
                              });
                            }}
                            className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button 
                            onClick={() => deleteOrder(order.id)}
                            className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <p className="text-sm flex items-center gap-2">
                          <strong>Telefone:</strong> {order?.phone}
                          <a 
                            href={`https://wa.me/${order?.phone?.replace(/\D/g, '')}`} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-green-600 hover:text-green-700 transition-colors"
                            title="Conversar no WhatsApp"
                          >
                            <MessageCircle size={18} />
                          </a>
                        </p>
                        <p className="text-sm"><strong>Endereço:</strong> {order?.address}</p>
                        <p className="text-sm"><strong>Aniversário:</strong> {order?.birthday}</p>
                        <p className="text-sm"><strong>E-mail:</strong> {order?.email}</p>
                        {order?.observation && <p className="text-sm italic text-gray-600">"{order.observation}"</p>}
                      </div>
                      <div className="bg-white/30 p-4 rounded-xl">
                        <h4 className="text-xs font-bold uppercase text-gray-500 mb-2">Itens do Pedido</h4>
                        <ul className="space-y-1">
                          {order?.items?.map((item: any, idx: number) => (
                            <li key={idx} className="text-sm flex justify-between">
                              <span>{item?.quantity}x {item?.title}</span>
                              <span className="font-mono">R$ {(item?.price * item?.quantity)?.toFixed(2).replace('.', ',')}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="glass p-12 rounded-2xl text-center text-gray-500">
                  Nenhum pedido encontrado.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      {/* Custom Confirm Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl p-8 text-center space-y-6"
            >
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <Trash2 size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-serif font-bold text-gray-800">{confirmModal.title}</h3>
                <p className="text-gray-500 text-sm">{confirmModal.message}</p>
              </div>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 font-bold"
                >
                  Cancelar
                </button>
                <button 
                  onClick={confirmModal.onConfirm}
                  className="flex-1 py-3 rounded-xl text-white font-bold shadow-lg"
                  style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
                >
                  Sim, Excluir
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Order Modal */}
      <AnimatePresence>
        {isEditingOrder && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditingOrder(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-2xl font-serif font-bold">Editar Pedido</h2>
                <button onClick={() => setIsEditingOrder(null)} className="p-2 hover:bg-gray-100 rounded-full">
                  <X size={24} />
                </button>
              </div>
              <form onSubmit={handleEditOrder} className="p-6 overflow-y-auto space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-gray-500">Nome do Cliente</label>
                  <input 
                    required
                    type="text" 
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={editOrderForm.customerName || ''}
                    onChange={e => setEditOrderForm({...editOrderForm, customerName: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Telefone</label>
                    <input 
                      required
                      type="text" 
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={editOrderForm.phone || ''}
                      onChange={e => setEditOrderForm({...editOrderForm, phone: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Aniversário</label>
                    <input 
                      type="text" 
                      className="w-full p-3 rounded-xl border border-gray-300"
                      value={editOrderForm.birthday || ''}
                      onChange={e => setEditOrderForm({...editOrderForm, birthday: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-gray-500">E-mail</label>
                  <input 
                    type="email" 
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={editOrderForm.email || ''}
                    onChange={e => setEditOrderForm({...editOrderForm, email: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-gray-500">Endereço</label>
                  <textarea 
                    rows={2}
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={editOrderForm.address || ''}
                    onChange={e => setEditOrderForm({...editOrderForm, address: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase text-gray-500">Observação</label>
                  <textarea 
                    rows={2}
                    className="w-full p-3 rounded-xl border border-gray-300"
                    value={editOrderForm.observation || ''}
                    onChange={e => setEditOrderForm({...editOrderForm, observation: e.target.value})}
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button 
                    type="button"
                    onClick={() => setIsEditingOrder(null)}
                    className="flex-1 py-3 rounded-xl bg-gray-100 text-gray-600 font-bold"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-3 rounded-xl text-white font-bold shadow-lg"
                    style={{ backgroundColor: settings?.primaryColor || '#865d39' }}
                  >
                    Salvar Alterações
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

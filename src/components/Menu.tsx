import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, serverTimestamp, doc, query, orderBy } from 'firebase/firestore';
import { Product, Order, Settings, Category } from '../types';
import { Plus, Minus, ShoppingBag, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';

export default function Menu() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<Settings>(() => {
    const cached = localStorage.getItem('menu_settings');
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {
        console.error('Menu: Erro ao carregar cache de configurações:', e);
      }
    }
    return {
      logo: 'https://i.ibb.co/391c12Hc/patitour-2026-03-27-T234742-847.png',
      primaryColor: '#865d39',
      whatsappNumber: '55',
      slug: 'easy-menu',
      brandName: 'Easy Menu'
    };
  });
  const [cart, setCart] = useState<{ [key: string]: number }>({});
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState<'summary' | 'form'>('summary');
  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    endereco: '',
    aniversario: '',
    observacao: '',
    email: ''
  });

  useEffect(() => {
    console.log('Menu: Inicilizando listeners...');
    setLoading(true);
    
    const unsubProducts = onSnapshot(query(collection(db, 'produtos'), orderBy('title')), (snapshot) => {
      const fetchedProducts = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      console.log('Menu: Produtos carregados:', fetchedProducts.length);
      setProducts(fetchedProducts);
      setLoading(false);
    }, (error) => {
      console.error('Menu: Erro ao carregar produtos:', error);
      setLoading(false);
    });

    const unsubCategories = onSnapshot(query(collection(db, 'categorias'), orderBy('order', 'asc')), (snapshot) => {
      const fetchedCategories = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category));
      console.log('Menu: Categorias carregadas:', fetchedCategories.length);
      setCategories(fetchedCategories);
    }, (error) => {
      console.error('Menu: Erro ao carregar categorias:', error);
    });

    const unsubSettings = onSnapshot(doc(db, 'configuracoes', 'geral'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as Settings;
        console.log('Menu: Configurações carregadas:', data.brandName);
        setSettings(data);
        localStorage.setItem('menu_settings', JSON.stringify(data));
      } else {
        console.warn('Menu: Documento de configurações não encontrado.');
      }
    }, (error) => {
      console.error('Menu: Erro ao carregar configurações:', error);
    });

    return () => {
      unsubProducts();
      unsubCategories();
      unsubSettings();
    };
  }, []);

  const addToCart = (id: string) => {
    setCart(prev => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const removeFromCart = (id: string) => {
    setCart(prev => {
      const newCart = { ...prev };
      if (newCart[id] > 1) {
        newCart[id] -= 1;
      } else {
        delete newCart[id];
      }
      return newCart;
    });
  };

  const cartItemsCount = Object.values(cart).reduce((a, b) => (a as number) + (b as number), 0) as number;
  const cartTotal = Object.entries(cart).reduce((total, [id, qty]) => {
    const product = products.find(p => p.id === id);
    return total + (product?.price || 0) * (qty as number);
  }, 0);

  const handleFinalizar = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const orderItems = Object.entries(cart).map(([id, qty]) => {
      const product = products.find(p => p.id === id)!;
      return {
        title: product.title,
        quantity: qty as number,
        price: product.price
      };
    });

    const orderData: Omit<Order, 'id'> = {
      customerName: formData.nome,
      phone: formData.telefone,
      address: formData.endereco,
      birthday: formData.aniversario,
      observation: formData.observacao,
      email: formData.email,
      items: orderItems,
      total: cartTotal,
      createdAt: serverTimestamp()
    };

    try {
      await addDoc(collection(db, 'pedidos'), orderData);
      
      const now = new Date();
      const timeStr = now.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
      const dateStr = now.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });

      // WhatsApp Message
      let message = `*Pedido - ${settings.brandName || settings.slug}*\n`;
      message += `*Data:* ${dateStr} às ${timeStr}\n\n`;
      message += `*Cliente:* ${formData.nome}\n`;
      message += `*Telefone:* ${formData.telefone}\n`;
      message += `*Endereço:* ${formData.endereco}\n`;
      message += `*Aniversário:* ${formData.aniversario}\n`;
      if (formData.observacao) message += `*Obs:* ${formData.observacao}\n`;
      message += `\n*Itens:*\n`;
      orderItems.forEach(item => {
        message += `- ${item.quantity}x ${item.title} (R$ ${(item.price * item.quantity).toFixed(2).replace('.', ',')})\n`;
      });
      message += `\n*Total: R$ ${cartTotal.toFixed(2).replace('.', ',')}*`;
      message += `\n\n*Obrigada pelo pedido, aguarde que entraremos em contato para confirmação!*`;

      const encodedMessage = encodeURIComponent(message);
      const whatsappUrl = `https://wa.me/${settings.whatsappNumber.replace(/\D/g, '')}?text=${encodedMessage}`;
      
      window.open(whatsappUrl, '_blank');
      setCart({});
      setIsModalOpen(false);
      setFormData({ nome: '', telefone: '', endereco: '', aniversario: '', observacao: '', email: '' });
    } catch (error) {
      console.error("Erro ao salvar pedido:", error);
    }
  };

  if (loading) return null;

  return (
    <div className="flex-grow flex flex-col items-center p-4 pb-32">
      {/* Logo */}
      <div className="mt-8 mb-4 relative">
        <div className="w-40 h-40 rounded-full bg-white p-1 shadow-2xl overflow-hidden flex items-center justify-center border-4 border-white">
          <img 
            src={settings.logo} 
            alt="Logo" 
            className="w-full h-full object-cover rounded-full"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      <h1 className="text-4xl font-serif font-bold mb-2 text-center tracking-tight" style={{ color: settings.primaryColor }}>
        {settings.brandName || 'Easy Menu'}
      </h1>
      <p className="font-medium mb-12 text-center" style={{ color: '#3f2b1b' }}>
        O sabor que você merece, a um clique de distância.
      </p>

      {/* Menu List - Vertical Sections */}
      <div className="w-full max-w-2xl space-y-12">
        {categories.length > 0 ? (
          categories.map((category) => {
            const categoryProducts = products.filter(p => p.categoryId === category.id);
            if (categoryProducts.length === 0) return null;

            return (
              <div key={category.id} className="space-y-6">
                <div className="border-b border-white/20 pb-2">
                  <h2 className="text-2xl font-serif font-italic italic" style={{ color: settings.primaryColor }}>
                    {category.title}
                  </h2>
                </div>
                <div className="space-y-4">
                  {categoryProducts.map((product) => (
                    <motion.div 
                      key={product.id}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      className="glass rounded-2xl p-4 flex gap-4 items-center"
                    >
                      <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-white/50">
                        <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-grow">
                        <h3 className="text-xl font-serif font-bold mb-1">{product.title}</h3>
                        <p className="text-sm text-gray-600 line-clamp-2 mb-2">{product.description}</p>
                        <p className="text-lg font-bold" style={{ color: settings.primaryColor }}>
                          R$ {product.price.toFixed(2).replace('.', ',')}
                        </p>
                      </div>
                      <div className="flex flex-col items-center gap-2">
                        {cart[product.id] > 0 && (
                          <>
                            <button 
                              onClick={() => addToCart(product.id)}
                              className="p-2 rounded-full text-white shadow-lg"
                              style={{ backgroundColor: settings.primaryColor }}
                            >
                              <Plus size={20} />
                            </button>
                            <span className="font-bold">{cart[product.id]}</span>
                            <button 
                              onClick={() => removeFromCart(product.id)}
                              className="p-2 rounded-full bg-white text-gray-600 shadow-md border border-gray-200"
                            >
                              <Minus size={20} />
                            </button>
                          </>
                        )}
                        {!cart[product.id] && (
                          <button 
                            onClick={() => addToCart(product.id)}
                            className="p-3 rounded-full text-white shadow-lg"
                            style={{ backgroundColor: settings.primaryColor }}
                          >
                            <Plus size={24} />
                          </button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center p-12 text-gray-500 glass rounded-2xl">
            Nenhum produto encontrado.
          </div>
        )}
      </div>

      {/* Floating Footer */}
      <AnimatePresence>
        {cartItemsCount > 0 && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-6 left-4 right-4 max-w-2xl mx-auto z-40"
          >
            <button 
              onClick={() => setIsModalOpen(true)}
              className="w-full h-16 rounded-2xl shadow-2xl flex items-center justify-between px-6 text-white font-bold text-lg transition-transform active:scale-95"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <div className="flex items-center gap-3">
                <ShoppingBag size={24} />
                <span>Ver Pedido</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-white/20 px-2 py-1 rounded-lg text-sm">{cartItemsCount} itens</span>
                <span>R$ {cartTotal.toFixed(2).replace('.', ',')}</span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsModalOpen(false);
                setCheckoutStep('summary');
              }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-[#ece6db] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-2xl font-serif font-bold">
                  {checkoutStep === 'summary' ? 'Resumo do Pedido' : 'Finalizar Pedido'}
                </h2>
                <button 
                  onClick={() => {
                    setIsModalOpen(false);
                    setCheckoutStep('summary');
                  }} 
                  className="p-2 hover:bg-gray-100 rounded-full"
                >
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-6 overflow-y-auto">
                {checkoutStep === 'summary' ? (
                  <div className="space-y-6">
                    <div className="space-y-4">
                      {Object.entries(cart).map(([id, qty]) => {
                        const product = products.find(p => p.id === id);
                        if (!product) return null;
                        return (
                          <div key={id} className="flex items-center gap-4 bg-white/40 p-3 rounded-2xl border border-white/20">
                            <img src={product.image} alt={product.title} className="w-12 h-12 rounded-lg object-cover" />
                            <div className="flex-grow">
                              <h4 className="font-bold text-sm">{product.title}</h4>
                              <p className="text-xs font-bold" style={{ color: settings.primaryColor }}>
                                R$ {(product.price * (qty as number)).toFixed(2).replace('.', ',')}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <button 
                                onClick={() => removeFromCart(id)}
                                className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-gray-600 shadow-sm border border-gray-100"
                              >
                                <Minus size={16} />
                              </button>
                              <span className="font-bold text-sm">{qty as number}</span>
                              <button 
                                onClick={() => addToCart(id)}
                                className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm"
                                style={{ backgroundColor: settings.primaryColor }}
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    
                    <div className="pt-4 border-t border-gray-200 flex items-center justify-between">
                      <span className="text-lg font-bold">Total</span>
                      <span className="text-2xl font-bold" style={{ color: settings.primaryColor }}>
                        R$ {cartTotal.toFixed(2).replace('.', ',')}
                      </span>
                    </div>

                    <button 
                      onClick={() => setCheckoutStep('form')}
                      className="w-full py-4 rounded-xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95"
                      style={{ backgroundColor: settings.primaryColor }}
                    >
                      Próximo: Seus Dados
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleFinalizar} className="space-y-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-gray-500">Nome Completo</label>
                      <input 
                        required
                        type="text" 
                        className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                        style={{ '--tw-ring-color': settings.primaryColor } as any}
                        value={formData.nome}
                        onChange={e => setFormData({...formData, nome: e.target.value})}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-gray-500">Telefone</label>
                        <input 
                          required
                          type="tel" 
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.telefone}
                          onChange={e => setFormData({...formData, telefone: e.target.value})}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold uppercase text-gray-500">Aniversário (Dia/Mês)</label>
                        <input 
                          required
                          type="text" 
                          placeholder="DD/MM"
                          className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                          style={{ '--tw-ring-color': settings.primaryColor } as any}
                          value={formData.aniversario}
                          onChange={e => {
                            let val = e.target.value.replace(/\D/g, '');
                            if (val.length > 4) val = val.slice(0, 4);
                            if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
                            setFormData({...formData, aniversario: val});
                          }}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-gray-500">E-mail</label>
                      <input 
                        required
                        type="email" 
                        className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                        style={{ '--tw-ring-color': settings.primaryColor } as any}
                        value={formData.email}
                        onChange={e => setFormData({...formData, email: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-gray-500">Endereço Completo</label>
                      <textarea 
                        required
                        rows={2}
                        className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                        style={{ '--tw-ring-color': settings.primaryColor } as any}
                        value={formData.endereco}
                        onChange={e => setFormData({...formData, endereco: e.target.value})}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold uppercase text-gray-500">Observação</label>
                      <textarea 
                        rows={2}
                        className="w-full p-3 rounded-xl border border-gray-300 focus:ring-2 outline-none"
                        style={{ '--tw-ring-color': settings.primaryColor } as any}
                        value={formData.observacao}
                        onChange={e => setFormData({...formData, observacao: e.target.value})}
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <button 
                        type="button"
                        onClick={() => setCheckoutStep('summary')}
                        className="px-6 py-4 rounded-xl bg-white border border-gray-200 font-bold text-gray-600"
                      >
                        Voltar
                      </button>
                      <button 
                        type="submit"
                        className="flex-grow py-4 rounded-xl text-white font-bold text-lg shadow-xl transition-transform active:scale-95"
                        style={{ backgroundColor: settings.primaryColor }}
                      >
                        Finalizar Pedido
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

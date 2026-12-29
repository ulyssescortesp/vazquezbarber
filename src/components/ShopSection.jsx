import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ShoppingBag, Store } from 'lucide-react';
import { formatPrice } from '../utils/dateFormat.js';

const SMOOTH_EASE = [0.22, 1, 0.36, 1];

export default function ShopSection({ products, loading, onSelectProduct }) {
  const [selectedCategory, setSelectedCategory] = useState('Todos');

  const categories = useMemo(() => {
    const unique = [...new Set(products.map((p) => p.category))];
    return ['Todos', ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    if (selectedCategory === 'Todos') return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  return (
    <section id="tienda" className="py-20 sm:py-24 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.75, ease: SMOOTH_EASE }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
        >
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.26em] text-[#996523] font-bold">
              <Store className="w-3.5 h-3.5" />
              Tienda • Solo Recolección en Barbería
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-[#1C1917] mt-2">
              Productos de Cuidado Profesional
            </h2>
            <p className="text-[#57534E] mt-3 text-sm sm:text-base leading-relaxed">
              Los mismos productos que usamos en tu corte. Aparta el tuyo eligiendo el día en
              que pasarás a recogerlo, o agrégalo directo al reservar tu cita.
            </p>
          </div>

          {/* Subtle Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all duration-300 cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#1C1917] text-[#FAF7F2] shadow-sm'
                    : 'bg-white text-[#57534E] border border-[#E7DFD2] hover:border-[#C88D42]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </motion.div>

        {/* 8 Products Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-80 rounded-3xl bg-[#EFE8DC] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filtered.map((product, idx) => (
              <motion.div
                key={product.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.65, delay: (idx % 4) * 0.06, ease: SMOOTH_EASE }}
                className="group bg-white rounded-3xl border border-[#E7DFD2] overflow-hidden flex flex-col justify-between shadow-[0_14px_34px_-22px_rgba(28,25,23,0.16)] hover:shadow-[0_22px_45px_-20px_rgba(28,25,23,0.22)] hover:-translate-y-1 transition-all duration-500 ease-out"
              >
                <div>
                  <div className="relative h-44 overflow-hidden bg-[#F3EDE3]">
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-106"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-sm text-[11px] font-semibold text-[#57534E]">
                      {product.category}
                    </span>
                  </div>

                  <div className="p-5 pb-3">
                    <h3 className="text-base font-bold text-[#1C1917] leading-snug">
                      {product.name}
                    </h3>
                    <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 border-t border-[#F4EFE6] flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#8A8178] block">
                      Recoge en tienda
                    </span>
                    <span className="text-lg font-bold text-[#1C1917]">
                      {formatPrice(product.price)}
                    </span>
                  </div>

                  <button
                    onClick={() => onSelectProduct(product)}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] hover:bg-[#1C1917] text-[#1C1917] hover:text-white border border-[#E2D6C3] hover:border-[#1C1917] text-xs font-semibold flex items-center gap-1.5 transition-all duration-300 cursor-pointer"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    Comprar
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

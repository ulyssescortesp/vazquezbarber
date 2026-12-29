import { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, Link2, Loader2, Package, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api } from '../api.js';
import { formatPrice } from '../utils/dateFormat.js';

const EMPTY_FORM = { name: '', description: '', price: '', category: '', image: '', preview: '' };

// Shrinks phone photos to a small JPEG so they fit comfortably in the database
function resizeImageFile(file, maxSize = 900, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const width = Math.round(img.width * scale);
      const height = Math.round(img.height * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo leer la imagen. Prueba con una foto JPG o PNG.'));
    };
    img.src = url;
  });
}

export default function AdminProductsTab({ onChanged }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [saving, setSaving] = useState(false);
  const [processingImage, setProcessingImage] = useState(false);
  const [formError, setFormError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const fileInputRef = useRef(null);
  const formRef = useRef(null);

  const categories = useMemo(
    () => [...new Set(products.map((p) => p.category).filter(Boolean))],
    [products]
  );

  async function loadProducts() {
    try {
      const data = await api.getProducts();
      setProducts(data.products || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function openForm(product = null) {
    setFormError('');
    setFeedback(null);
    setShowUrlInput(false);
    setEditingId(product?.id || null);
    setForm(
      product
        ? {
            name: product.name,
            description: product.description,
            price: String(product.price),
            category: product.category,
            image: '',
            preview: product.image_url,
          }
        : { ...EMPTY_FORM }
    );
    requestAnimationFrame(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function closeForm() {
    setForm(null);
    setEditingId(null);
    setFormError('');
  }

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setProcessingImage(true);
    try {
      const dataUrl = await resizeImageFile(file);
      setForm((prev) => ({ ...prev, image: dataUrl, preview: dataUrl }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setProcessingImage(false);
    }
  }

  function handleUrlChange(value) {
    setForm((prev) => ({ ...prev, image: value, preview: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const price = Number(form.price);
    if (!form.name.trim() || !form.description.trim() || !form.category.trim()) {
      setFormError('Completa nombre, descripción y categoría.');
      return;
    }
    if (!Number.isInteger(price) || price < 0) {
      setFormError('El precio debe ser un número entero en pesos (sin centavos).');
      return;
    }
    if (!editingId && !form.image) {
      setFormError('Agrega una foto del producto.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      category: form.category.trim(),
      price,
      ...(form.image ? { image: form.image.trim() } : {}),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.adminUpdateProduct(editingId, payload);
      } else {
        await api.adminCreateProduct(payload);
      }
      setFeedback({
        type: 'success',
        text: editingId ? 'Producto actualizado.' : 'Producto agregado a la tienda.',
      });
      closeForm();
      await loadProducts();
      onChanged?.();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(product) {
    if (!window.confirm(`¿Eliminar "${product.name}" de la tienda? Los pedidos anteriores se conservan.`)) {
      return;
    }
    setFeedback(null);
    try {
      await api.adminDeleteProduct(product.id);
      if (editingId === product.id) closeForm();
      setFeedback({ type: 'success', text: `"${product.name}" eliminado de la tienda.` });
      await loadProducts();
      onChanged?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  }

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E2D6C3] text-sm text-[#1C1917] placeholder-[#A8A29E] focus:outline-none focus:border-[#B87E33]';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-2xl font-bold text-[#1C1917] flex items-center gap-2">
            <Package className="w-5 h-5 text-[#B87E33]" />
            Productos de la tienda
          </h3>
          <p className="text-xs text-[#78716C] mt-1">
            Agrega, edita o quita productos. Los cambios se ven en la página al instante.
          </p>
        </div>
        {!form && (
          <button
            type="button"
            onClick={() => openForm()}
            className="primary-button px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Agregar producto
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {form && (
        <form ref={formRef} onSubmit={handleSubmit} className="soft-card rounded-3xl p-5 sm:p-6 space-y-5 scroll-mt-24">
          <div className="flex items-center justify-between">
            <h4 className="text-lg font-bold text-[#1C1917]">
              {editingId ? 'Editar producto' : 'Nuevo producto'}
            </h4>
            <button
              type="button"
              onClick={closeForm}
              className="p-2 rounded-xl text-[#78716C] hover:text-[#1C1917] hover:bg-[#E7DFD2]/70 cursor-pointer"
              aria-label="Cerrar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid md:grid-cols-5 gap-5">
            {/* Image picker */}
            <div className="md:col-span-2 space-y-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-52 md:h-auto md:aspect-square rounded-2xl border-2 border-dashed border-[#DDD2C0] bg-[#FAF7F2] hover:border-[#B87E33] overflow-hidden flex items-center justify-center relative cursor-pointer transition-colors"
              >
                {form.preview ? (
                  <img
                    src={form.preview}
                    alt="Vista previa"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0.2';
                    }}
                  />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-[#A8A29E] text-sm">
                    <ImagePlus className="w-8 h-8" />
                    Toca para subir una foto
                  </span>
                )}
                {processingImage && (
                  <span className="absolute inset-0 bg-white/70 flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#B87E33]" />
                  </span>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs font-semibold text-[#996523] hover:underline cursor-pointer"
                >
                  {form.preview ? 'Cambiar foto' : 'Subir foto'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowUrlInput((v) => !v)}
                  className="text-xs text-[#78716C] hover:text-[#1C1917] flex items-center gap-1 cursor-pointer"
                >
                  <Link2 className="w-3 h-3" />
                  Usar enlace de imagen
                </button>
              </div>
              {showUrlInput && (
                <input
                  type="url"
                  placeholder="https://..."
                  value={form.image.startsWith('data:') ? '' : form.image}
                  onChange={(e) => handleUrlChange(e.target.value)}
                  className={inputCls}
                />
              )}
            </div>

            {/* Fields */}
            <div className="md:col-span-3 space-y-3">
              <div>
                <label className="text-xs text-[#57534E] font-medium block mb-1">Nombre del producto</label>
                <input
                  type="text"
                  maxLength={80}
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej. Pomada Mate Natural"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="text-xs text-[#57534E] font-medium block mb-1">Detalles</label>
                <textarea
                  rows={3}
                  maxLength={400}
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Para qué sirve, aroma, tamaño..."
                  className={`${inputCls} resize-none`}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[#57534E] font-medium block mb-1">Precio (MXN)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={form.price}
                    onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                    placeholder="250"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="text-xs text-[#57534E] font-medium block mb-1">Categoría</label>
                  <input
                    type="text"
                    list="product-categories"
                    maxLength={40}
                    value={form.category}
                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                    placeholder="Cabello, Barba..."
                    className={inputCls}
                  />
                  <datalist id="product-categories">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              {formError && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {formError}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={saving || processingImage}
                  className="primary-button px-6 py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingId ? 'Guardar cambios' : 'Agregar a la tienda'}
                </button>
                <button
                  type="button"
                  onClick={closeForm}
                  className="px-5 py-3 rounded-xl text-sm font-semibold text-[#57534E] border border-[#DDD2C0] bg-white hover:bg-[#F3EDE3] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {loading ? (
        <div className="soft-card rounded-3xl p-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#B87E33]" />
        </div>
      ) : products.length === 0 ? (
        <div className="soft-card rounded-3xl p-10 text-center text-sm text-[#78716C]">
          No hay productos en la tienda. Agrega el primero.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((p) => (
            <div key={p.id} className="soft-card rounded-3xl overflow-hidden flex flex-col">
              <div className="h-40 bg-[#F3EDE3]">
                <img src={p.image_url} alt={p.name} loading="lazy" className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex-1 flex flex-col gap-1.5">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="font-semibold text-sm text-[#1C1917] leading-snug">{p.name}</h4>
                  <span className="text-sm font-bold text-[#996523] shrink-0">{formatPrice(p.price)}</span>
                </div>
                <span className="self-start px-2 py-0.5 rounded-full bg-[#F3EDE3] text-[10px] font-semibold uppercase tracking-wider text-[#8C5B20]">
                  {p.category}
                </span>
                <p className="text-xs text-[#78716C] line-clamp-2">{p.description}</p>
                <div className="flex gap-2 pt-2 mt-auto">
                  <button
                    type="button"
                    onClick={() => openForm(p)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#1C1917] bg-white border border-[#E2D6C3] hover:border-[#B87E33] cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 cursor-pointer"
                    aria-label={`Eliminar ${p.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { X, Gift, Image as ImageIcon, Save, Upload, Sparkles } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProductFormModal({ product, isOpen, onClose, onSaved, usdtRate = 792 }) {
  const { showToast } = useAuth();

  const [title, setTitle] = useState('');
  const [titleEditedManually, setTitleEditedManually] = useState(false);
  const [category, setCategory] = useState('Gift Card');
  const [subcategory, setSubcategory] = useState('Gift Card Roblox');
  const [robuxAmount, setRobuxAmount] = useState('800');
  const [price, setPrice] = useState('10.00');
  const [stock, setStock] = useState('50');
  const [badge, setBadge] = useState('Popular');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('Código Digital (1-5 min)');
  const [imageSourceMode, setImageSourceMode] = useState('auto'); // 'auto' | 'upload' | 'url'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (product) {
      setTitle(product.title || '');
      setTitleEditedManually(true);
      setCategory(product.category || 'Gift Card');
      setSubcategory(product.subcategory || 'Gift Card Roblox');
      setRobuxAmount(product.robuxAmount !== undefined ? String(product.robuxAmount) : '800');
      setPrice(product.price !== undefined ? String(product.price) : '10.00');
      setStock(product.stock !== undefined ? String(product.stock) : '50');
      setBadge(product.badge || 'Popular');
      const existingImg = product.imageUrl && !product.imageUrl.includes('unsplash') ? product.imageUrl : '';
      setImageUrl(existingImg);
      setImageSourceMode(existingImg ? (existingImg.startsWith('data:') ? 'upload' : 'url') : 'auto');
      setDescription(product.description || '');
      setDeliveryTime(product.deliveryTime || 'Código Digital (1-5 min)');
    } else {
      setTitle('Gift Card Roblox 800 Robux');
      setTitleEditedManually(false);
      setCategory('Gift Card');
      setSubcategory('Gift Card Roblox');
      setRobuxAmount('800');
      setPrice('10.00');
      setStock('50');
      setBadge('Popular');
      setImageUrl('');
      setImageSourceMode('auto');
      setDescription('Tarjeta de regalo oficial de Roblox canjeable por 800 Robux directamente en tu cuenta.');
      setDeliveryTime('Código Digital (1-5 min)');
    }
  }, [product, isOpen]);

  if (!isOpen) return null;

  const handleRobuxAmountChange = (val) => {
    setRobuxAmount(val);
    const num = parseInt(val, 10);
    if (!titleEditedManually && !isNaN(num) && num > 0) {
      setTitle(`Gift Card Roblox ${num.toLocaleString()} Robux`);
      if (!product) {
        setDescription(`Tarjeta de regalo oficial de Roblox canjeable por ${num.toLocaleString()} Robux directamente en tu cuenta.`);
      }
    }
  };

  // Handle Local File Upload from PC with Automatic Compression
  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Selecciona un archivo de imagen válido (.png, .jpg, .webp)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 800;
        const MAX_HEIGHT = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setImageUrl(compressedDataUrl);
        showToast('¡Imagen optimizada y cargada desde tu equipo!');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const finalImage = imageSourceMode === 'auto' ? '' : (imageUrl ? imageUrl.trim() : '');
      const parsedRobux = parseInt(robuxAmount, 10) || 0;
      const payload = {
        title: title.trim() || `Gift Card Roblox ${parsedRobux.toLocaleString()} Robux`,
        category,
        subcategory: category === 'Gift Card' ? 'Gift Card Roblox' : subcategory,
        robuxAmount: parsedRobux,
        price: parseFloat(price),
        stock: parseInt(stock, 10) || 0,
        badge,
        imageUrl: finalImage,
        description,
        deliveryTime
      };

      if (product) {
        const res = await apiService.updateProduct(product.id, payload);
        if (res.success) {
          showToast(res.message || 'Gift Card actualizada con éxito.');
          onSaved();
          onClose();
        }
      } else {
        const res = await apiService.createProduct(payload);
        if (res.success) {
          showToast(res.message || '¡Gift Card añadida al catálogo!');
          onSaved();
          onClose();
        }
      }
    } catch (err) {
      showToast(err.message || 'Error al guardar la Gift Card.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const rateNum = parseFloat(usdtRate) || 792;
  const priceNum = parseFloat(price) || 0;
  const previewBs = (priceNum * rateNum).toLocaleString('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  return (
    <div className="modal-overlay">
      <div className="glass-card" style={{
        width: '100%',
        maxWidth: '600px',
        maxHeight: '92vh',
        overflowY: 'auto',
        padding: '2rem',
        position: 'relative',
        boxShadow: 'var(--shadow-glow)'
      }}>
        <button
          onClick={onClose}
          className="btn btn-outline btn-sm"
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', borderRadius: '50%', width: '36px', height: '36px', padding: 0 }}
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <div style={{
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'var(--primary-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#04101A'
          }}>
            <Gift size={22} />
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
              {product ? 'Editar Gift Card de Roblox' : 'Nueva Gift Card de Roblox'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
              Define la cantidad de Robux y el precio en USD (se convierte automáticamente a Bs.).
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Main Gift Card Fields: Robux Amount & Price USD */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.85rem',
            background: 'rgba(56, 189, 248, 0.06)',
            border: '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '14px',
            padding: '1rem'
          }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 700, marginBottom: '0.3rem' }}>
                Cantidad de Robux (R$):
              </label>
              <input
                type="number"
                min="1"
                step="1"
                className="input-field"
                placeholder="Ej: 800"
                value={robuxAmount}
                onChange={(e) => handleRobuxAmountChange(e.target.value)}
                style={{ fontWeight: 800, fontSize: '1.05rem' }}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 700, marginBottom: '0.3rem' }}>
                Precio ($ USD):
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                className="input-field"
                placeholder="10.00"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                style={{ fontWeight: 800, fontSize: '1.05rem' }}
                required
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--accent-gold)', marginTop: '0.25rem', fontWeight: 700 }}>
                Equivale en tienda a: Bs. {previewBs}
              </div>
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
              Título en el Catálogo:
            </label>
            <input
              type="text"
              className="input-field"
              placeholder="Ej: Gift Card Roblox 800 Robux"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setTitleEditedManually(true);
              }}
              required
            />
          </div>

          {/* IMAGE SELECTOR */}
          <div style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid var(--border-color)',
            borderRadius: 'var(--radius-md)',
            padding: '1rem'
          }}>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#FFF', marginBottom: '0.6rem' }}>
              Imagen de la Gift Card:
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', marginBottom: '0.85rem' }}>
              <button
                type="button"
                onClick={() => setImageSourceMode('auto')}
                className={`btn btn-sm ${imageSourceMode === 'auto' ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '0.74rem', gap: '0.3rem' }}
              >
                <Sparkles size={14} /> Diseño Tarjeta
              </button>

              <button
                type="button"
                onClick={() => setImageSourceMode('upload')}
                className={`btn btn-sm ${imageSourceMode === 'upload' ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '0.74rem', gap: '0.3rem' }}
              >
                <Upload size={14} /> Subir Foto
              </button>

              <button
                type="button"
                onClick={() => setImageSourceMode('url')}
                className={`btn btn-sm ${imageSourceMode === 'url' ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '0.74rem', gap: '0.3rem' }}
              >
                <ImageIcon size={14} /> Link / URL
              </button>
            </div>

            {imageSourceMode === 'auto' && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.5rem 0.25rem' }}>
                Usará el diseño oficial de <strong style={{ color: 'var(--primary)' }}>Tarjeta Gift Card ROBUX SHOP</strong> mostrando automáticamente <strong>{(parseInt(robuxAmount, 10) || 0).toLocaleString()} R$</strong>.
              </div>
            )}

            {imageSourceMode === 'upload' && (
              <div>
                <label
                  htmlFor="file-upload-input"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.25rem 1rem',
                    border: '2px dashed var(--primary)',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(56, 189, 248, 0.05)',
                    cursor: 'pointer'
                  }}
                >
                  <Upload size={26} color="var(--primary)" style={{ marginBottom: '0.4rem' }} />
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#FFF' }}>
                    Seleccionar imagen desde tu dispositivo
                  </span>
                </label>
                <input
                  id="file-upload-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  style={{ display: 'none' }}
                />
                {imageUrl && (
                  <div style={{ marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img src={imageUrl} alt="Vista previa" style={{ width: '52px', height: '52px', borderRadius: '8px', objectFit: 'contain', background: '#000' }} />
                    <span style={{ fontSize: '0.76rem', color: 'var(--success)' }}>✓ Imagen cargada</span>
                  </div>
                )}
              </div>
            )}

            {imageSourceMode === 'url' && (
              <div>
                <input
                  type="text"
                  className="input-field"
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Categoría:
              </label>
              <select
                className="input-field"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ background: '#0F1424' }}
              >
                <option value="Gift Card">Gift Card</option>
                <option value="Robux">Robux</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Stock Disponible:
              </label>
              <input
                type="number"
                min="0"
                className="input-field"
                placeholder="50"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Entrega:
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Código Digital (1-5 min)"
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
              Etiqueta / Badge:
            </label>
            <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
              {['Popular', 'Más Vendida', 'Mejor Valor', 'Digital', 'VIP', 'Nuevo'].map(rarity => (
                <button
                  key={rarity}
                  type="button"
                  onClick={() => setBadge(rarity)}
                  className={`btn btn-sm ${badge === rarity ? 'btn-primary' : 'btn-outline'}`}
                  style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem', borderRadius: '12px' }}
                >
                  {rarity}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="input-field"
              placeholder="Ej: Popular, Digital..."
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
              Descripción Breve:
            </label>
            <textarea
              className="input-field"
              rows={2}
              placeholder="Descripción de la Gift Card..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '0.5rem' }}
          >
            <Save size={18} />
            {loading ? 'Guardando...' : product ? 'Guardar Cambios' : 'Añadir Gift Card al Catálogo'}
          </button>
        </form>
      </div>
    </div>
  );
}

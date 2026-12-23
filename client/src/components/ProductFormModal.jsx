import React, { useState, useEffect } from 'react';
import { X, Gift, Image as ImageIcon, Save, Upload, Sparkles, Gamepad2 } from 'lucide-react';
import { apiService } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ProductFormModal({ product, isOpen, onClose, onSaved, usdtRate = 792 }) {
  const { showToast, logout } = useAuth();

  const [title, setTitle] = useState('');
  const [titleEditedManually, setTitleEditedManually] = useState(false);
  const [category, setCategory] = useState('Roblox');
  const [robuxAmount, setRobuxAmount] = useState('1000');
  const [usdValue, setUsdValue] = useState('10');
  const [priceBs, setPriceBs] = useState('11250');
  const [stock, setStock] = useState('99');
  const [badge, setBadge] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('Directo a tu cuenta');
  const [imageSourceMode, setImageSourceMode] = useState('auto'); // 'auto' | 'upload' | 'url'
  const [loading, setLoading] = useState(false);

  const rateNum = parseFloat(usdtRate) || 792;

  useEffect(() => {
    if (product) {
      const cat = product.category === 'PlayStation' ? 'PlayStation' : 'Roblox';
      setTitle(product.title || '');
      setTitleEditedManually(true);
      setCategory(cat);
      setRobuxAmount(product.robuxAmount !== undefined ? String(product.robuxAmount) : '0');
      setUsdValue(product.usdValue !== undefined ? String(product.usdValue) : '0');
      const existingBs = product.priceBs && parseFloat(product.priceBs) > 0
        ? parseFloat(product.priceBs)
        : Number(((parseFloat(product.price) || 0) * rateNum).toFixed(2));
      setPriceBs(String(existingBs));
      setStock(product.stock !== undefined ? String(product.stock) : '99');
      setBadge(product.badge || '');
      const existingImg = product.imageUrl && !product.imageUrl.includes('unsplash') ? product.imageUrl : '';
      setImageUrl(existingImg);
      setImageSourceMode(existingImg ? (existingImg.startsWith('data:') ? 'upload' : 'url') : 'auto');
      setDescription(product.description || '');
      setDeliveryTime(product.deliveryTime || 'Directo a tu cuenta');
    } else {
      setTitle('1.000 Robux');
      setTitleEditedManually(false);
      setCategory('Roblox');
      setRobuxAmount('1000');
      setUsdValue('10');
      setPriceBs('11250');
      setStock('99');
      setBadge('');
      setImageUrl('');
      setImageSourceMode('auto');
      setDescription('Entrega rápida y segura directo a tu cuenta de Roblox.');
      setDeliveryTime('Directo a tu cuenta');
    }
  }, [product, isOpen, rateNum]);

  if (!isOpen) return null;

  const isPlayStation = category === 'PlayStation';

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    if (!titleEditedManually) {
      if (nextCat === 'PlayStation') {
        const val = parseFloat(usdValue) || 10;
        setTitle(`PlayStation $${val} USD`);
        setDescription('Entrega rápida y segura directo a tu cuenta PlayStation.');
      } else {
        const num = parseInt(robuxAmount, 10) || 1000;
        setTitle(`${num.toLocaleString('es-VE')} Robux`);
        setDescription('Entrega rápida y segura directo a tu cuenta de Roblox.');
      }
    }
  };

  const handleRobuxAmountChange = (val) => {
    setRobuxAmount(val);
    const num = parseInt(val, 10);
    if (!titleEditedManually && !isNaN(num) && num > 0) {
      setTitle(`${num.toLocaleString('es-VE')} Robux`);
    }
  };

  const handleUsdValueChange = (val) => {
    setUsdValue(val);
    const num = parseFloat(val);
    if (!titleEditedManually && !isNaN(num) && num > 0) {
      setTitle(`PlayStation $${num} USD`);
    }
  };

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
      const parsedRobux = isPlayStation ? 0 : (parseInt(robuxAmount, 10) || 0);
      const parsedUsdVal = isPlayStation ? (parseFloat(usdValue) || 0) : 0;
      const parsedBs = parseFloat(priceBs) || 0;
      const computedUsd = Number((parsedBs / rateNum).toFixed(2));

      const payload = {
        title: title.trim() || (isPlayStation ? `PlayStation $${parsedUsdVal} USD` : `${parsedRobux.toLocaleString('es-VE')} Robux`),
        category,
        subcategory: isPlayStation ? 'Catálogo PlayStation' : 'Catálogo Robux',
        robuxAmount: parsedRobux,
        usdValue: parsedUsdVal,
        priceBs: parsedBs,
        price: computedUsd,
        stock: parseInt(stock, 10) || 0,
        badge: badge.trim(),
        imageUrl: finalImage,
        description,
        deliveryTime
      };

      if (product) {
        const res = await apiService.updateProduct(product.id, payload);
        if (res.success) {
          showToast(res.message || 'Paquete actualizado con éxito.');
          onSaved();
          onClose();
        }
      } else {
        const res = await apiService.createProduct(payload);
        if (res.success) {
          showToast(res.message || '¡Paquete añadido al catálogo!');
          onSaved();
          onClose();
        }
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        showToast('Tu sesión de administrador expiró. Inicia sesión nuevamente.', 'error');
        onClose();
        logout();
        return;
      }
      showToast(err.message || 'Error al guardar el paquete.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const parsedBsPreview = parseFloat(priceBs) || 0;
  const previewUsd = (parsedBsPreview / rateNum).toFixed(2);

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
            background: isPlayStation ? 'linear-gradient(135deg, #00439C 0%, #0070D1 100%)' : 'var(--primary-gradient)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: isPlayStation ? '#FFF' : '#04101A'
          }}>
            {isPlayStation ? <Gamepad2 size={22} /> : <Gift size={22} />}
          </div>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#FFF', margin: 0 }}>
              {product ? 'Editar Paquete del Catálogo' : 'Nuevo Paquete de Catálogo'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>
              Selecciona si es de Roblox o PlayStation y define el precio exacto en Bolívares.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          
          {/* Platform Switch */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={() => handleCategoryChange('Roblox')}
              className={`btn btn-sm ${!isPlayStation ? 'btn-primary' : 'btn-outline'}`}
            >
              Catálogo Roblox
            </button>
            <button
              type="button"
              onClick={() => handleCategoryChange('PlayStation')}
              className={`btn btn-sm ${isPlayStation ? 'btn-primary' : 'btn-outline'}`}
              style={isPlayStation ? { background: 'linear-gradient(135deg, #00439C 0%, #0070D1 100%)', color: '#FFF' } : undefined}
            >
              Catálogo PlayStation
            </button>
          </div>

          {/* Main Fields: Amount & Exact Price Bs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.85rem',
            background: isPlayStation ? 'rgba(37, 99, 235, 0.1)' : 'rgba(56, 189, 248, 0.06)',
            border: isPlayStation ? '1px solid rgba(59, 130, 246, 0.35)' : '1px solid rgba(56, 189, 248, 0.25)',
            borderRadius: '14px',
            padding: '1rem'
          }}>
            {isPlayStation ? (
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: '#93C5FD', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Monto PlayStation ($ USD):
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className="input-field"
                  placeholder="Ej: 10"
                  value={usdValue}
                  onChange={(e) => handleUsdValueChange(e.target.value)}
                  style={{ fontWeight: 800, fontSize: '1.05rem' }}
                  required
                />
              </div>
            ) : (
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Cantidad de Robux (R$):
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className="input-field"
                  placeholder="Ej: 1000"
                  value={robuxAmount}
                  onChange={(e) => handleRobuxAmountChange(e.target.value)}
                  style={{ fontWeight: 800, fontSize: '1.05rem' }}
                  required
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--accent-gold)', fontWeight: 700, marginBottom: '0.3rem' }}>
                Precio Exacto (Bs.):
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                className="input-field"
                placeholder="Ej: 11250"
                value={priceBs}
                onChange={(e) => setPriceBs(e.target.value)}
                style={{ fontWeight: 800, fontSize: '1.05rem' }}
                required
              />
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Ref. saldo: ~${previewUsd} USD (tasa {rateNum})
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
              placeholder={isPlayStation ? 'Ej: PlayStation $10 USD' : 'Ej: 1.000 Robux'}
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
              Imagen del Paquete:
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.4rem', marginBottom: '0.85rem' }}>
              <button
                type="button"
                onClick={() => setImageSourceMode('auto')}
                className={`btn btn-sm ${imageSourceMode === 'auto' ? 'btn-primary' : 'btn-outline'}`}
                style={{ fontSize: '0.74rem', gap: '0.3rem' }}
              >
                <Sparkles size={14} /> Diseño Auto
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
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '0.35rem 0.2rem' }}>
                Usará el diseño oficial compacto de <strong style={{ color: isPlayStation ? '#60A5FA' : 'var(--primary)' }}>
                  {isPlayStation ? 'PlayStation' : 'Roblox'}
                </strong>.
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
                    padding: '1.1rem 1rem',
                    border: '2px dashed var(--primary)',
                    borderRadius: 'var(--radius-md)',
                    background: 'rgba(56, 189, 248, 0.05)',
                    cursor: 'pointer'
                  }}
                >
                  <Upload size={24} color="var(--primary)" style={{ marginBottom: '0.35rem' }} />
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

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Disponibilidad:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                <button
                  type="button"
                  onClick={() => setStock('99')}
                  className={`btn btn-sm ${(parseInt(stock, 10) || 0) > 0 ? 'btn-primary' : 'btn-outline'}`}
                  style={(parseInt(stock, 10) || 0) > 0 ? { background: 'linear-gradient(135deg, #22C55E 0%, #16A34A 100%)', color: '#FFF' } : undefined}
                >
                  Disponible
                </button>
                <button
                  type="button"
                  onClick={() => setStock('0')}
                  className={`btn btn-sm ${(parseInt(stock, 10) || 0) <= 0 ? 'btn-primary' : 'btn-outline'}`}
                  style={(parseInt(stock, 10) || 0) <= 0 ? { background: 'linear-gradient(135deg, #EF4444 0%, #B91C1C 100%)', color: '#FFF' } : { borderColor: 'var(--danger)', color: 'var(--danger)' }}
                >
                  Agotada
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
                Entrega:
              </label>
              <input
                type="text"
                className="input-field"
                placeholder="Código Digital Gift Card"
                value={deliveryTime}
                onChange={(e) => setDeliveryTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
              Etiqueta / Badge (opcional):
            </label>
            <div style={{ display: 'flex', gap: '0.35rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
              {['', '¡Más Vendido!', 'Popular', 'Mejor Valor', 'Nuevo'].map(rarity => (
                <button
                  key={rarity || 'none'}
                  type="button"
                  onClick={() => setBadge(rarity)}
                  className={`btn btn-sm ${badge === rarity ? 'btn-primary' : 'btn-outline'}`}
                  style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem', borderRadius: '12px' }}
                >
                  {rarity || 'Sin etiqueta'}
                </button>
              ))}
            </div>
            <input
              type="text"
              className="input-field"
              placeholder="Ej: ¡Más Vendido! (dejar vacío si no aplica)"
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
              placeholder="Descripción del paquete..."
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
            {loading ? 'Guardando...' : product ? 'Guardar Cambios' : 'Añadir al Catálogo'}
          </button>
        </form>
      </div>
    </div>
  );
}

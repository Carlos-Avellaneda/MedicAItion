import { useState } from 'react';
import axios from 'axios';

export function AgregarPacienteModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: (msg: string) => void }) {
  const [form, setForm] = useState({ id: '', nombre: '', sexo: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const resp = await axios.post('http://localhost:8080/api/pacientes/registrar', form);
      setMessage(resp.data.message);
      onSuccess(resp.data.message);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-card">
        <button className="close-btn" onClick={onClose}>×</button>
        <h3 className="panel-title">Agregar paciente</h3>
        <p className="subtitle">Registra un nuevo paciente para generar su historia clínica.</p>

        <form onSubmit={handleSubmit} className="form-grid" style={{ marginTop: 10 }}>
          <div className="field">
            <label className="label">ID</label>
            <input className="input" name="id" value={form.id} onChange={handleChange} required placeholder="ID interno" />
          </div>
          <div className="field">
            <label className="label">Nombre</label>
            <input className="input" name="nombre" value={form.nombre} onChange={handleChange} required placeholder="Nombre completo" />
          </div>
          <div className="field">
            <label className="label">Sexo</label>
            <select className="select" name="sexo" value={form.sexo} onChange={handleChange} required>
              <option value="">Seleccione</option>
              <option value="Masculino">Masculino</option>
              <option value="Femenino">Femenino</option>
            </select>
          </div>

          <div className="actions-row" style={{ gridColumn: '1 / -1', marginTop: 6 }}>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%' }}>
              {loading ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>

        {error && <div style={{ color: '#c53030', marginTop: 10 }}>{error}</div>}
        {message && <div style={{ color: '#2e7d32', marginTop: 10 }}>{message}</div>}
      </div>
    </div>
  );
}

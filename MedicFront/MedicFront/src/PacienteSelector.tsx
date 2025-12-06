import { useEffect, useState } from 'react';
import axios from 'axios';

export type PacienteResumen = {
  id: string;
  ultimaHistoria: string;
  nombre: string;
};

export type PacienteDetalle = {
  id: string;
  nombre: string;
  edad: number;
  sexo: string;
  historial: { fecha: string; historia: string }[];
};

export function PacienteSelector({ onSelect, onAddPaciente, onConnectionChange }: {
  onSelect: (id: string) => void;
  onAddPaciente: () => void;
  onConnectionChange?: (status: 'ok' | 'error', message?: string) => void;
}) {
  const [pacientes, setPacientes] = useState<PacienteResumen[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    axios.get('http://localhost:8080/api/pacientes')
      .then(r => setPacientes(r.data))
      .then(() => onConnectionChange?.('ok'))
      .catch(e => {
        const msg = e instanceof Error ? e.message : String(e);
        setError(msg);
        onConnectionChange?.('error', msg);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = pacientes.filter((p) =>
    p.nombre.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="card">
      <div className="panel-heading">
        <div>
          <p className="subtitle">Listado de pacientes</p>
          <h2 className="panel-title">Pacientes</h2>
        </div>
        <div className="actions-row">
          <input
            className="input"
            style={{ minWidth: 220 }}
            placeholder="Buscar por nombre"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button className="btn" onClick={onAddPaciente}>+ Agregar paciente</button>
        </div>
      </div>

      {loading && <div className="muted">Cargando...</div>}
      {error && <div style={{ color: '#c53030' }}>{error}</div>}

      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Última Historia</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(p => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.nombre}</td>
              <td className="muted">{p.ultimaHistoria}</td>
              <td>
                <button className="btn btn-primary" onClick={() => onSelect(p.id)}>Seleccionar</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

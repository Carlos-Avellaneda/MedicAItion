import { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

type Paciente = {
  nombre: string;
  edad: number | '';
  sexo: string;
  documento: string;
};

type Antecedentes = {
  personalesPatologicos: string;
  personalesNoPatologicos: string;
  quirurgicos: string;
  familiares: string;
  alergicos: string;
  medicacionActual: string;
};

type FormDataShape = {
  paciente: Paciente;
  motivoConsulta: string;
  enfermedadActual: string;
  antecedentes: Antecedentes;
  revisionSistemas: string;
  examenFisico: string;
  resultadosPrevios: string;
  impresionDiagnostica: string;
  plan: string;
  embarazo: boolean;
};

interface HistoriaClinicaProps {
  paciente: Paciente;
  pacienteId?: string | null;
  onVolver: () => void;
}

function HistoriaClinica({ paciente, pacienteId, onVolver }: HistoriaClinicaProps) {
  const [loading, setLoading] = useState(false);
  const [resultado, setResultado] = useState<any>(null);
  const [lastSimple, setLastSimple] = useState<any>(null);

  const [formData, setFormData] = useState<FormDataShape>({
    paciente: paciente || { nombre: '', edad: '', sexo: '', documento: pacienteId || '' },
    motivoConsulta: '',
    enfermedadActual: '',
    antecedentes: {
      personalesPatologicos: '',
      personalesNoPatologicos: '',
      quirurgicos: '',
      familiares: '',
      alergicos: '',
      medicacionActual: '',
    },
    revisionSistemas: '',
    examenFisico: '',
    resultadosPrevios: '',
    impresionDiagnostica: '',
    plan: '',
    embarazo: false,
  });

  // Sincroniza datos del paciente entrante y usa el ID como documento si no viene uno
  useEffect(() => {
    if (!paciente) return;
    setFormData((prev) => ({
      ...prev,
      paciente: {
        ...prev.paciente,
        ...paciente,
        documento: paciente.documento || (paciente as any).id || pacienteId || '',
      },
    }));
  }, [paciente, pacienteId]);

  // ================================
  // Actualizar campos de formulario
  // ================================
  const updateField = (path: string, value: any) => {
    setFormData((prev) => {
      const copy = JSON.parse(JSON.stringify(prev)) as FormDataShape;
      const keys = path.split('.');
      let current: any = copy;

      for (let i = 0; i < keys.length - 1; i++) {
        if (current[keys[i]] === undefined) current[keys[i]] = {};
        current = current[keys[i]];
      }

      if (path === 'paciente.edad') {
        current[keys[keys.length - 1]] = value === '' ? '' : Number(value);
      } else if (path === 'embarazo') {
        current[keys[keys.length - 1]] = value;
      } else {
        current[keys[keys.length - 1]] = value;
      }

      return copy;
    });
  };

  // ================================
  // Enviar a un endpoint
  // ================================
  const sendToEndpoint = async (endpoint: string) => {
    try {
      setLoading(true);
      const resp = await axios.post(`http://localhost:8080${endpoint}`, formData);
      setResultado(resp.data);

      if (endpoint === '/api/historia/simple') {
        setLastSimple(resp.data);
      }
    } catch (e: unknown) {
      setResultado({ error: e instanceof Error ? e.message : String(e) });
    } finally {
      setLoading(false);
    }
  };

  // ================================
  // Descargar Word
  // ================================
  // Permite al usuario elegir la ruta destino usando File System Access API (con fallback).
  const handleWordDownload = async () => {
    try {
      setLoading(true);

      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const sanitizedName = (formData.paciente.nombre || 'Paciente')
        .trim()
        .replace(/\s+/g, '_')
        .replace(/[^a-zA-Z0-9_-]/g, '');
      const filename = `${sanitizedName || 'Paciente'}_${yyyy}-${mm}-${dd}.docx`;
      const win = window as any; // Access extended FS API without TS error
      const supportsPicker = typeof win.showSaveFilePicker === 'function';

      // Captura el handle de guardado inmediatamente para conservar el gesto de usuario
      let fileHandle: any = null;
      if (supportsPicker && (navigator as any).userActivation?.isActive) {
        try {
          fileHandle = await win.showSaveFilePicker({
            suggestedName: filename,
            types: [
              {
                description: 'Documento Word',
                accept: {
                  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
                },
              },
            ],
          });
        } catch (err: any) {
          if (err?.name === 'AbortError') {
            setResultado({ error: 'Guardado cancelado por el usuario.' });
            return;
          }
          // Si el picker falla, caemos al fallback clásico más abajo.
        }
      }

      let simpleData = lastSimple;
      if (!simpleData) {
        const respSimple = await axios.post('http://localhost:8080/api/historia/simple', formData);
        simpleData = respSimple.data;
        setLastSimple(simpleData);
      }

      const respWord = await axios.post('http://localhost:8080/api/historia/word', simpleData, {
        responseType: 'blob',
      });

      const blob = new Blob([respWord.data], {
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });

      if (fileHandle) {
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
        setResultado({ ok: true, mensaje: 'Archivo Word guardado correctamente.' });
        return;
      }

      // Fallback clásico: descarga a la carpeta por defecto del navegador.
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      setResultado({ ok: true, mensaje: 'Archivo Word descargado.' });
    } catch (e: any) {
      setResultado({ error: e.message || String(e) });
    } finally {
      setLoading(false);
    }
  };

  // ================================
  // Render
  // ================================
  const renderMarkdown = (text?: string) => {
    if (!text) return null;
    const html = text
      .replace(/\n/g, '<br/>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />;
  };

  return (
    <div className="content-area" style={{ marginTop: 0 }}>
      <button className="back-link" onClick={onVolver}>
        ← Volver a pacientes
      </button>

      <div className="card">
        <div className="panel-heading">
          <div>
            <p className="subtitle">Paciente seleccionado</p>
            <h1 className="panel-title">Generar Historia Clínica</h1>
          </div>
          <div className="chip">
            <span className="status-dot" />
            IA clínica preparada
          </div>
        </div>

        <div className="patient-card">
          <div>
            <div className="label">Nombre</div>
            <div>{formData.paciente.nombre || 'Sin nombre'}</div>
          </div>
          <div>
            <div className="label">Edad</div>
            <div>{formData.paciente.edad || '—'}</div>
          </div>
          <div>
            <div className="label">Sexo</div>
            <div>{formData.paciente.sexo || '—'}</div>
          </div>
          <div>
            <div className="label">Documento</div>
            <div>{formData.paciente.documento || '—'}</div>
          </div>
          <div className="badge-ghost">Embarazo: {formData.embarazo ? 'Sí' : 'No'}</div>
        </div>

        <div className="section-card" style={{ marginTop: 14 }}>
          <h2 className="section-title">Datos del paciente</h2>
          <p className="section-subtitle">Completa o corrige la ficha antes de enviar a la IA.</p>

          <div className="form-grid">
            <div className="field">
              <label className="label">Nombre</label>
              <input
                className="input"
                value={formData.paciente.nombre}
                onChange={(e) => updateField('paciente.nombre', e.target.value)}
                placeholder="Nombre completo"
              />
            </div>

            <div className="field">
              <label className="label">Edad</label>
              <input
                className="input"
                type="number"
                value={formData.paciente.edad}
                onChange={(e) => updateField('paciente.edad', e.target.value)}
                placeholder="Ej. 45"
              />
            </div>

            <div className="field">
              <label className="label">Sexo</label>
              <input
                className="input"
                value={formData.paciente.sexo}
                onChange={(e) => updateField('paciente.sexo', e.target.value)}
                placeholder="Masculino, Femenino, Otro"
              />
            </div>

            <div className="field">
              <label className="label">Documento</label>
              <input
                className="input"
                value={formData.paciente.documento}
                onChange={(e) => updateField('paciente.documento', e.target.value)}
                placeholder="Número de documento"
              />
            </div>

            <div className="field">
              <label className="label">¿Embarazo?</label>
              <select
                className="select"
                value={formData.embarazo ? 'true' : 'false'}
                onChange={(e) => updateField('embarazo', e.target.value === 'true')}
              >
                <option value="false">No</option>
                <option value="true">Sí</option>
              </select>
            </div>
          </div>
        </div>

        <div className="section-card" style={{ marginTop: 14 }}>
          <h2 className="section-title">Historia Clínica</h2>
          <p className="section-subtitle">Redacta la historia; la IA la validará y resumirá.</p>

          <div className="field">
            <label className="label">Motivo de consulta</label>
            <textarea
              className="textarea"
              value={formData.motivoConsulta}
              onChange={(e) => updateField('motivoConsulta', e.target.value)}
              placeholder="Describe el motivo principal de la consulta"
            />
          </div>

          <div className="field">
            <label className="label">Enfermedad actual</label>
            <textarea
              className="textarea"
              value={formData.enfermedadActual}
              onChange={(e) => updateField('enfermedadActual', e.target.value)}
              placeholder="Evolución, síntomas, hallazgos relevantes"
            />
          </div>
        </div>

        <div className="section-card" style={{ marginTop: 14 }}>
          <h2 className="section-title">Antecedentes</h2>
          <p className="section-subtitle">Añade antecedentes clave para contexto clínico.</p>

          <div className="form-grid">
            <div className="field">
              <label className="label">Personales patológicos</label>
              <textarea
                className="textarea"
                value={formData.antecedentes.personalesPatologicos}
                onChange={(e) => updateField('antecedentes.personalesPatologicos', e.target.value)}
                placeholder="Enfermedades previas, crónicas"
              />
            </div>

            <div className="field">
              <label className="label">Toxicológicos</label>
              <textarea
                className="textarea"
                value={formData.antecedentes.personalesNoPatologicos}
                onChange={(e) => updateField('antecedentes.personalesNoPatologicos', e.target.value)}
                placeholder="Consumo de sustancias, tabaco, alcohol"
              />
            </div>

            <div className="field">
              <label className="label">Quirúrgicos</label>
              <textarea
                className="textarea"
                value={formData.antecedentes.quirurgicos}
                onChange={(e) => updateField('antecedentes.quirurgicos', e.target.value)}
                placeholder="Procedimientos previos"
              />
            </div>

            <div className="field">
              <label className="label">Familiares</label>
              <textarea
                className="textarea"
                value={formData.antecedentes.familiares}
                onChange={(e) => updateField('antecedentes.familiares', e.target.value)}
                placeholder="Antecedentes heredofamiliares"
              />
            </div>

            <div className="field">
              <label className="label">Alérgicos</label>
              <textarea
                className="textarea"
                value={formData.antecedentes.alergicos}
                onChange={(e) => updateField('antecedentes.alergicos', e.target.value)}
                placeholder="Fármacos, alimentos"
              />
            </div>

            <div className="field">
              <label className="label">Medicación actual</label>
              <textarea
                className="textarea"
                value={formData.antecedentes.medicacionActual}
                onChange={(e) => updateField('antecedentes.medicacionActual', e.target.value)}
                placeholder="Dosis, frecuencia"
              />
            </div>
          </div>
        </div>

        <div className="section-card" style={{ marginTop: 14 }}>
          <h2 className="section-title">Examen físico y estudios</h2>
          <p className="section-subtitle">Detalla hallazgos y resultados previos.</p>

          <div className="field">
            <label className="label">Revisión de sistemas</label>
            <textarea
              className="textarea"
              value={formData.revisionSistemas}
              onChange={(e) => updateField('revisionSistemas', e.target.value)}
              placeholder="Organiza por sistemas"
            />
          </div>

          <div className="field">
            <label className="label">Examen físico</label>
            <textarea
              className="textarea"
              value={formData.examenFisico}
              onChange={(e) => updateField('examenFisico', e.target.value)}
              placeholder="Signos vitales, exploración"
            />
          </div>

          <div className="field">
            <label className="label">Resultados previos</label>
            <textarea
              className="textarea"
              value={formData.resultadosPrevios}
              onChange={(e) => updateField('resultadosPrevios', e.target.value)}
              placeholder="Laboratorio, gabinete"
            />
          </div>

          <div className="field">
            <label className="label">Impresión diagnóstica</label>
            <textarea
              className="textarea"
              value={formData.impresionDiagnostica}
              onChange={(e) => updateField('impresionDiagnostica', e.target.value)}
              placeholder="Probables diagnósticos"
            />
          </div>

          <div className="field">
            <label className="label">Plan</label>
            <textarea
              className="textarea"
              value={formData.plan}
              onChange={(e) => updateField('plan', e.target.value)}
              placeholder="Manejo, estudios solicitados"
            />
          </div>
        </div>

        <div className="actions-row" style={{ marginTop: 16 }}>
          <button
            className="btn"
            onClick={() => sendToEndpoint('/api/historia/validar')}
            disabled={loading}
          >
            {loading ? 'Validando...' : 'Validar Historia'}
          </button>

          <button
            className="btn"
            onClick={() => sendToEndpoint('/api/historia/inteligente')}
            disabled={loading}
          >
            {loading ? 'Generando...' : 'Generar Inteligente'}
          </button>

          <button
            className="btn"
            onClick={() => sendToEndpoint('/api/historia/simple')}
            disabled={loading}
          >
            {loading ? 'Generando...' : 'Generar Simple'}
          </button>

          <button
            className="btn btn-text"
            onClick={handleWordDownload}
            disabled={loading}
            title="Descargar Word"
          >
            {loading ? 'Descargando...' : '↓ Descargar Word'}
          </button>
        </div>

        {resultado && (
          <div className="result-card">
            <div className="inline-badge"> Resultado</div>

            {resultado.error ? (
              <div className="pill-error">{resultado.error}</div>
            ) : resultado.mensaje ? (
              <div className="pill-ok">{resultado.mensaje}</div>
            ) : (
              <div className="result-grid">
                <div className="result-block">
                  <div className="result-title">Fecha</div>
                  <div className="prose">{resultado.fecha || '—'}</div>
                  {resultado.ok && <div className="pill-ok" style={{ marginTop: 8 }}>OK</div>}
                </div>

                <div className="result-block">
                  <div className="result-title">Análisis IA</div>
                  {renderMarkdown(resultado.ai)}
                </div>

                <div className="result-block">
                  <div className="result-title">Reglas</div>
                  {resultado.rules?.errors?.length ? (
                    <div className="pill-error">{resultado.rules.errors.length} error(es)</div>
                  ) : null}
                  {resultado.rules?.warnings?.length ? (
                    <div className="pill-warning">{resultado.rules.warnings.length} warning(s)</div>
                  ) : null}
                  <div className="prose" style={{ marginTop: 8 }}>
                    {resultado.rules?.errors?.map((e: string, idx: number) => (
                      <div key={`err-${idx}`}>• {e}</div>
                    ))}
                    {resultado.rules?.warnings?.map((w: string, idx: number) => (
                      <div key={`warn-${idx}`}>• {w}</div>
                    ))}
                  </div>
                </div>

                <div className="result-block" style={{ gridColumn: '1 / -1' }}>
                  <div className="result-title">Historia generada</div>
                  <pre className="code-block">{resultado.historiaClinica || 'Sin datos'}</pre>
                </div>

                {resultado.ai_warning && (
                  <div className="result-block" style={{ gridColumn: '1 / -1' }}>
                    <div className="result-title">Alertas IA</div>
                    {renderMarkdown(resultado.ai_warning)}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default HistoriaClinica;

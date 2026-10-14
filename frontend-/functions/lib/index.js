"use strict";
/**
 * @file index.ts
 * @description Cloud Functions backend. Contiene el motor de notificaciones diferidas (Cron Job)
 * y la auditoría de seguridad post-subida (Magic Bytes Validation) para Firebase Storage.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditUploadedFile = exports.procesarNotificacionesDiferidas = void 0;
// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
const scheduler_1 = require("firebase-functions/v2/scheduler");
const storage_1 = require("firebase-functions/v2/storage");
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const storage_2 = require("firebase-admin/storage");
// [B] Librerías de terceros (Vendor)
const nodemailer = __importStar(require("nodemailer"));
// [C] Componentes, Hooks, Utils y Estilos internos
// (No aplica para este entrypoint de backend)
// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
// Inicialización global de Firebase Admin
// Inicialización global de Firebase Admin protegida
// Inicialización global de Firebase Admin protegida
if ((0, app_1.getApps)().length === 0) {
    (0, app_1.initializeApp)();
}
const db = (0, firestore_1.getFirestore)();
const storage = (0, storage_2.getStorage)();
const CONSTANTS = {
    // 35 minutos en milisegundos para producción
    GRACE_PERIOD_MS: 35 * 60 * 1000,
    SENDER_EMAIL: '"CoroSync Liturgia" <sakrilegvonleben@gmail.com>',
    SMTP_USER: 'sakrilegvonleben@gmail.com',
    SMTP_PASS: 'mdct skta uafn kyxv', // ⚠️ NOTA: ASVS V13: En producción, esto debe venir de un Gestor de Secretos de Google Cloud.
};
const MAGIC_BYTES = {
    // Definiciones hexadecimales de los archivos permitidos
    MP3_ID3: '494433', // ID3 tag (mp3)
    MP3_SYNC: 'fffb', // Sync word (mp3 sin tag)
    WAV: '52494646', // RIFF (wav)
    M4A: '000000', // ftypM4A (Los primeros bytes varían un poco, usaremos un validador parcial)
};
// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/** Configuración Singleton del transportador de correos */
const mailTransporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: CONSTANTS.SMTP_USER,
        pass: CONSTANTS.SMTP_PASS
    }
});
/**
 * Función pura auxiliar que inyecta los datos de Firestore en la plantilla HTML
 */
function generarPlantillaHtml(evento) {
    const repertorioHtml = evento.setlist && evento.setlist.length > 0
        ? evento.setlist.map((cancionId) => `
            <tr>
              <td style="padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #334155;">
                <span style="color: #2563eb; margin-right: 8px;">🎵</span> ID de canción: ${cancionId}
              </td>
            </tr>
          `).join('')
        : '<tr><td style="font-style: italic; color: #94a3b8;">Sin repertorio asignado.</td></tr>';
    const notasHtml = evento.descripcion
        ? `
            <h3 style="margin: 0 0 8px 0; font-size: 14px; font-weight: 800; color: #1e293b; text-transform: uppercase;">Observaciones</h3>
            <div style="background-color: #f8fafc; border-left: 3px solid #2563eb; padding: 12px 16px; border-radius: 4px; font-size: 14px; color: #475569; margin-bottom: 24px;">
              ${evento.descripcion}
            </div>
          `
        : '';
    return `
    <!DOCTYPE html>
    <html lang="es">
    <head><meta charset="UTF-8"><title>Notificación CoroSync</title></head>
    <body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: sans-serif;">
      <table width="100%" style="padding: 30px 15px;">
        <tr><td align="center">
          <table width="600" style="background-color: #ffffff; border-radius: 16px; overflow: hidden;">
            <tr>
              <td style="background-color: #0f172a; padding: 32px; text-align: center;">
                <span style="color: #60a5fa; font-size: 13px; font-weight: 700;">COROSYNC LITURGIA</span>
                <h1 style="color: #ffffff; margin: 8px 0 0 0; font-size: 22px;">Planificación Litúrgica</h1>
                <p style="color: #94a3b8; margin: 6px 0 0 0;">${evento.coro || 'Coro Parroquial'}</p>
              </td>
            </tr>
            <tr>
              <td style="padding: 30px;">
                <p style="color: #334155; margin-bottom: 20px;">Estimado párroco, se ha agendado la siguiente actividad:</p>
                <table width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 24px;">
                  <tr>
                    <td style="padding: 20px;">
                      <strong>Actividad:</strong> ${evento.titulo} (${evento.tipo})<br><br>
                      <strong>Fecha:</strong> ${evento.fecha} a las ${evento.hora} hrs<br><br>
                      <strong>Temporada:</strong> ${evento.tiempo_liturgico || 'Ordinario'}
                    </td>
                  </tr>
                </table>
                <h3 style="font-size: 14px; font-weight: 800; color: #1e293b;">REPERTORIO SELECCIONADO</h3>
                <table width="100%" style="margin-bottom: 24px;">${repertorioHtml}</table>
                ${notasHtml}
                <table width="100%" style="background-color: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px;">
                  <tr><td style="padding: 14px; text-align: center; color: #1d4ed8; font-weight: 600; font-size: 13px;">
                    📅 El registro de Google Calendar se habilitará en la siguiente fase de desarrollo.
                  </td></tr>
                </table>
              </td>
            </tr>
          </table>
        </td></tr>
      </table>
    </body>
    </html>
    `;
}
// ============================================================================
// 4. NÚCLEO / CLOUD FUNCTIONS (EXPORTS)
// ============================================================================
/**
 * MOTOR DE EJECUCIÓN DIFERIDA (GRACE PERIOD)
 * Revisa cada minuto si hay eventos pendientes de notificar que ya superaron su ventana de gracia.
 */
exports.procesarNotificacionesDiferidas = (0, scheduler_1.onSchedule)("every 1 minutes", async () => {
    const ahora = new Date();
    console.log(`[Cron Job] Iniciando revisión a las ${ahora.toISOString()}`);
    try {
        const snapshot = await db.collection('events')
            .where('notificarAutoridad', '==', true)
            .where('notificacionEnviada', '==', false)
            .get();
        if (snapshot.empty) {
            console.log('[Cron Job] No hay notificaciones pendientes.');
            return;
        }
        const batch = db.batch();
        for (const doc of snapshot.docs) {
            const evento = doc.data();
            if (!evento.createdAt || !evento.destinatariosNotificacion || evento.destinatariosNotificacion.length === 0) {
                continue; // Documento mal formado o sin destinatarios
            }
            const fechaCreacion = new Date(evento.createdAt);
            const tiempoTranscurrido = ahora.getTime() - fechaCreacion.getTime();
            if (tiempoTranscurrido >= CONSTANTS.GRACE_PERIOD_MS) {
                console.log(`[Notificando] Evento: ${evento.titulo}. Tiempo transcurrido: ${tiempoTranscurrido}ms`);
                const mailOptions = {
                    from: CONSTANTS.SENDER_EMAIL,
                    to: evento.destinatariosNotificacion.join(','),
                    subject: `Planificación Litúrgica: ${evento.titulo}`,
                    html: generarPlantillaHtml(evento)
                };
                await mailTransporter.sendMail(mailOptions);
                console.log(`[Éxito] Correo despachado a: ${evento.destinatariosNotificacion.join(',')}`);
                batch.update(doc.ref, { notificacionEnviada: true });
            }
        }
        await batch.commit();
        console.log('[Cron Job] Revisión finalizada exitosamente.');
    }
    catch (error) {
        console.error('[Error Crítico] Fallo en el motor de notificaciones:', error);
    }
});
/**
 * AUDITORÍA DE SEGURIDAD POST-SUBIDA (MAGIC BYTES VALIDATION)
 * ASVS V5.2.2: Reacciona a la subida de un archivo. Descarga los primeros bytes
 * para verificar que es auténtico. Si es un archivo falso/malicioso, lo borra.
 */
exports.auditUploadedFile = (0, storage_1.onObjectFinalized)(async (event) => {
    var _a;
    const bucket = storage.bucket(event.data.bucket);
    const file = bucket.file(event.data.name);
    console.log(`[Seguridad] Auditando archivo recién subido: ${file.name}`);
    // Si no es de la carpeta de canciones, lo ignoramos para no gastar recursos
    if (!file.name.startsWith('songs/'))
        return;
    try {
        // Descargamos solo los primeros 4 bytes del archivo (para no cargar el archivo entero en memoria)
        const [buffer] = await file.download({ start: 0, end: 3 });
        const hexHeader = buffer.toString('hex').toLowerCase();
        console.log(`[Seguridad] Firma hexadecimal detectada: ${hexHeader}`);
        let isAuthentic = false;
        // Validamos TXT (Suelen ser legibles en texto plano, verificamos que no contengan firmas binarias de ejecutables como '4d5a' - MZ/EXE)
        if (event.data.contentType === 'text/plain') {
            if (hexHeader.startsWith('4d5a') || hexHeader.startsWith('7f454c46')) {
                isAuthentic = false; // Es un EXE o ELF disfrazado de texto
            }
            else {
                isAuthentic = true;
            }
        }
        // Validamos Audio
        else if ((_a = event.data.contentType) === null || _a === void 0 ? void 0 : _a.startsWith('audio/')) {
            if (hexHeader.startsWith(MAGIC_BYTES.MP3_ID3) ||
                hexHeader.startsWith(MAGIC_BYTES.MP3_SYNC) ||
                hexHeader.startsWith(MAGIC_BYTES.WAV) ||
                hexHeader.startsWith(MAGIC_BYTES.M4A) // M4A (mp4) es más complejo, pero la cabecera inicia con bytes vacíos seguidos de ftyp
            ) {
                isAuthentic = true;
            }
        }
        if (!isAuthentic) {
            console.warn(`[ALERTA DE SEGURIDAD] Archivo malicioso detectado. Eliminando: ${file.name}`);
            await file.delete();
            // Opcional: Podrías buscar en Firestore si el archivo fue registrado en la base de datos y borrar el documento también.
        }
        else {
            console.log(`[Seguridad] Archivo validado y auténtico: ${file.name}`);
        }
    }
    catch (error) {
        console.error(`[Error] Fallo al auditar el archivo ${file.name}:`, error);
        // Fail Secure: Si no podemos auditarlo, por seguridad lo borramos.
        await file.delete();
    }
});
__exportStar(require("./authTriggers"), exports);
//# sourceMappingURL=index.js.map
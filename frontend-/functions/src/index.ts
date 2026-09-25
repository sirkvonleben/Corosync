// functions/src/index.ts

import { onSchedule } from "firebase-functions/v2/scheduler";
import * as admin from "firebase-admin";
import * as nodemailer from "nodemailer";

// Inicializa la conexión con tu proyecto CorosyncB
admin.initializeApp();
const db = admin.firestore();

// Configuración del servidor de correos (Nodemailer)
// NOTA: Para Gmail, debes crear una "Contraseña de aplicación" en los ajustes de seguridad de tu cuenta de Google.
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {user: 'sakrilegvonleben@gmail.com',
    pass: 'mdct skta uafn kyxv'
    }
});

/**
 * MOTOR DE EJECUCIÓN DIFERIDA (GRACE PERIOD)
 * Se ejecuta cada 1 minuto utilizando Firebase Functions v2.
 */
export const procesarNotificacionesDiferidas = onSchedule("every 1 minutes", async (event) => {
    const ahora = new Date();
    // TIEMPO DE GRACIA: Cambiar a (35 * 60 * 1000) para producción
    const TIEMPO_DE_GRACIA_MS = 2 * 60 * 1000; 

    console.log(`[Cron Job] Iniciando revisión a las ${ahora.toISOString()}`);

    try {
        const snapshot = await db.collection('eventos') 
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
            const fechaCreacion = evento.createdAt ? new Date(evento.createdAt) : null;

            if (fechaCreacion) {
                const tiempoTranscurrido = ahora.getTime() - fechaCreacion.getTime();

                // Si ya pasaron los 2 minutos...
                if (tiempoTranscurrido >= TIEMPO_DE_GRACIA_MS) {
                    console.log(`[Notificando] Evento: ${evento.titulo}. Tiempo transcurrido: ${tiempoTranscurrido}ms`);

                    // 1. Armar el correo con la plantilla HTML
                    const mailOptions = {
                        from: '"CoroSync Liturgia" <tu_correo@gmail.com>', // 👈 REEMPLAZA AQUÍ TAMBIÉN
                        to: evento.destinatariosNotificacion.join(','),
                        subject: `Planificación Litúrgica: ${evento.titulo}`,
                        html: generarPlantillaHtml(evento)
                    };

                    // 2. Despachar el correo
                    await transporter.sendMail(mailOptions);
                    console.log(`[Éxito] Correo despachado a: ${evento.destinatariosNotificacion.join(',')}`);

                    // 3. Marcar en la BD como enviado para que no se repita
                    batch.update(doc.ref, { notificacionEnviada: true });
                }
            }
        }

        // Ejecutar todas las actualizaciones en Firestore
        await batch.commit();
        console.log('[Cron Job] Revisión finalizada exitosamente.');
        
    } catch (error) {
        console.error('[Error Crítico] Fallo en el motor de notificaciones:', error);
    }
});

/**
 * Función auxiliar que inyecta los datos de Firestore en la plantilla HTML
 */
function generarPlantillaHtml(evento: any): string {
    const repertorioHtml = evento.setlist && evento.setlist.length > 0 
        ? evento.setlist.map((cancionId: string) => `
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
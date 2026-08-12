# 🎶 CoroSync - App Frontend (React Native & Expo)

CoroSync es una aplicación móvil híbrida diseñada bajo el patrón *Offline-First* para la gestión logística y musical de coros parroquiales. Este documento detalla la configuración del entorno, despliegue y generación de empaquetados (APK/iOS).

---

## 🛠️ 1. Prerrequisitos del Sistema

Para garantizar la estabilidad del entorno de desarrollo y la correcta compilación nativa, se requiere tener instalado:

*   **Node.js:** Versión 18.x LTS o superior (Gestor de paquetes `npm` incluido).
*   **Java Development Kit (JDK):** Versión 17 (Requerido por Gradle para compilar Android).
*   **Android Studio:** Configurado con un emulador (Virtual Device) activo o un dispositivo físico conectado con "Depuración USB" habilitada.
*   **Expo CLI:** Herramienta global de desarrollo (`npm install -g expo-cli`).
*   **EAS CLI:** Herramienta para generar las builds en la nube (`npm install -g eas-cli`).
*   **Cuenta de Firebase:** Proyecto configurado con Authentication y Cloud Firestore.

---

## 🚀 2. Instalación y Gestión de Dependencias

Clona el repositorio y configura las dependencias locales. Se ha optimizado el árbol de dependencias para evitar conflictos entre librerías heredadas de React Native.

```bash
# 1. Clonar el repositorio
git clone [https://github.com/tu-usuario/corosync-frontend.git](https://github.com/tu-usuario/corosync-frontend.git)

# 2. Ingresar al directorio
cd corosync-frontend

# 3. Instalación de dependencias
# Nota técnica: Se utiliza --legacy-peer-deps para resolver autónomamente 
# conflictos de versiones estrictas entre React Navigation y librerías de UI.
npm install --legacy-peer-deps
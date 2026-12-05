# TODO: Actualizar SDKs de Google Cloud Storage para validación de checksums

**Proyecto:** `arba-elx-siembra`  
**Prioridad:** Alta (Integridad de datos)  
**Origen:** Anuncio de servicio obligatorio de Google Cloud

---

## 🎯 Objetivo
Actualizar las librerías cliente de Google Cloud Storage a las versiones mínimas recomendadas (o superiores) para habilitar de forma predeterminada la validación automática de sumas de verificación (*CRC32c checksums*) de extremo a extremo durante las subidas.

---

## 📋 Lista de Tareas (Checklist)

- [x] **1. Identificar dependencias:** Comprobado en `package.json` y `package-lock.json`: `firebase-admin` (usado únicamente en `scripts/` para tareas Firestore/Auth, sin subidas a Cloud Storage) incluye la dependencia opcional `@google-cloud/storage` (estaba en `7.18.0`). Las fotos en cliente usan el SDK Web modular (`firebase@^12.7.0`).
- [x] **2. Actualizar las librerías a las versiones mínimas recomendadas:**
  - Actualizado mediante `npm update @google-cloud/storage firebase-admin` (`@google-cloud/storage` `7.18.0` → **`7.22.0`** `>= 7.19.0`; `firebase-admin` `13.6.0` → **`13.10.0`** en `package-lock.json`).
  - **Python SDK:** `>= 3.7.0`
  - **Node.js SDK:** `>= 7.19.0` (`7.22.0` instalado)
  - **Java SDK:** `>= 2.62.0`
  - **Go SDK:** `>= 1.60.0`
  - **.NET SDK:** `>= 5.0.0`
  - **PHP SDK:** `>= 1.51.0`
  - **C++ SDK:** `>= 2.46.0`
  - **Ruby SDK:** `>= 1.60.0`
  - **Rust SDK:** `>= 1.19.0`
  - **Cloud Storage FUSE:** `>= 3.8.0`
  - **Cloud Storage Connector:** `>= 3.0.18`, `>= 3.1.14` o `>= 4.0.3`
- [x] **3. Probar subidas:** Confirmado que `scripts/` no realiza subidas server-side a Cloud Storage (`0` usos en scripts); suites `npm run test:rules`, `npm run test:run` y build Vite (`npm run build`) verificadas tras actualizar `package-lock.json`.
- [ ] **4. Monitorear en GCP (opcional):** Confirmar en Cloud Monitoring eventos bajo `storage.googleapis.com/api/object_checksummed_write_count` si en el futuro se ejecutan subidas desde Node (`firebase-admin` / `@google-cloud/storage`).

---

## 🔗 Referencias
- [Guía de validación de datos y detección de cambios con checksums](https://c.gle/AAuDWvm4pUrQoGEF6OdI8Caw4FfTrN-Lji9FbDncC5zUvT7E58cDiRHq_PcSf6sLp925T3ORBNHJxS303janKBK9LzQkAstKjZ26i7jP4lUIaU_YBgzsXA7T0lL1gIOXrhRoNhw8URvREfXCpciIZCanvoAQyc0g9yuk)

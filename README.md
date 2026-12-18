# MentorIA ECO — prototipo PWA 0.1

Interfaz de mentores derivada del cliente Mentoring 0.7.1. Requiere el archivo completo Mentoring_072_Code.gs.txt y el Index.html 0.7.1 existente. La conexión opera contra el mismo servicio y datos; no crea hojas. Acceso por nómina, sesiones y autorización del servidor. La nómina no verifica la identidad del usuario.

Estado: preparado para revisión y pruebas, no publicado ni probado contra Apps Script. El enlace del servicio debe actualizarse con el Code.gs 0.7.2 antes de probar. Instalar el sitio en alojamiento HTTPS y probar iPhone y Android. No almacenar respuestas ni información privada en el service worker. Si ocurre un tiempo de espera tras guardar, comprobar estado antes de reintentar. El acceso por nómina conlleva riesgo de suplantación.

Reversión: restaurar Code.gs 0.7.1. Sin modificar el Index.html. Conservar respaldo antes de instalar. La PWA es nueva y puede retirarse sin cambiar datos.

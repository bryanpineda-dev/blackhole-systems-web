/** Shared Spanish UI strings. Technical values and visitor content are not translated. */
(function (BH) {
    'use strict';
    BH.localeMessages = BH.localeMessages || {};
    BH.localeMessages.es = {
        'locale.unsaved': 'Hay contenido sin guardar. ¿Querés cambiar de idioma y descartarlo?',
        'header.open': 'Abrir menú', 'header.close': 'Cerrar menú', 'loader.label': 'Cargando Blackhole Systems',
        'project.industry': 'Sector', 'project.type': 'Tipo', 'project.role': 'Participación', 'project.association': 'Colaboración',
        'project.direct': 'Desarrollo directo', 'project.solo': 'Desarrollador único', 'project.technologies': 'Tecnologías del proyecto',
        'project.details': 'VER_DETALLES', 'project.live': 'VER_SITIO', 'project.source': 'VER_CÓDIGO',
        'project.preview': 'Vista del proyecto {name}', 'project.visible': ' / {count} proyectos visibles',
        'project.inquiry': '¡Hola Blackhole Systems! Vi {name} ({id}) en el portafolio de Blackhole Systems y quiero consultar un proyecto similar.\n\nQuiero compartirte mi idea y conversar sobre el alcance, plazo y próximos pasos.\n\nhttps://blackholesys.com/es/#deployments',
        'project.inquiryLabel': 'Consultar un proyecto similar a {name} por WhatsApp',
        'project.status.DEPLOYED': 'PUBLICADO', 'project.status.IN_PROGRESS': 'EN_DESARROLLO', 'project.status.LOCAL_APP': 'APP_LOCAL',
        'project.status.WINDOWS_APP': 'APP_WINDOWS', 'project.status.WORDPRESS_APP': 'APP_WORDPRESS', 'project.status.EXPERIMENT': 'EXPERIMENTO',
        'reviews.choose': 'Elegir una reseña', 'reviews.show': 'Mostrar reseña de {name} ({index} de {count})',
        'reviews.card': '{name}, {index} de {count}', 'reviews.status': 'Reseña {index} de {count}: {name}',
        'quote.required': 'Completá {field}.', 'quote.length': '{field}: máximo {max} caracteres.',
        'quote.nameLength': 'Tu nombre completo debe tener un máximo de 160 caracteres.',
        'quote.unavailable': 'El formulario no está disponible. Contactá a Blackhole Systems por WhatsApp.', 'quote.unavailableButton': 'NO DISPONIBLE',
        'quote.sendingButton': 'ENVIANDO...', 'quote.sending': 'Enviando los datos de tu proyecto...',
        'quote.failed': 'No se pudo enviar la solicitud. Tus datos siguen aquí; reintentá o contactá a Blackhole Systems por WhatsApp.',
        'quote.rateLimited': 'Recibimos varias solicitudes desde tu conexión. Esperá un momento antes de reintentar; tus datos siguen aquí.',
        'quote.invalid': 'Revisá los datos del formulario y volvé a intentar. Conservamos lo que escribiste.',
        'quote.receivedButton': 'SOLICITUD RECIBIDA', 'quote.received': 'Recibimos tu solicitud. Blackhole Systems te contactará para revisar el proyecto.',
        'quote.newEdits': 'Recibimos la solicitud. Los cambios posteriores siguen aquí y no se incluyeron en ese envío.',
        'quote.retryButton': 'REINTENTAR', 'quote.timeout': 'El servidor no respondió a tiempo. Tus datos siguen aquí. Reintentá o contactá a Blackhole Systems por WhatsApp.',
        'quote.error': 'No se pudo completar el envío. Reintentá o usá WhatsApp.',
        'newsletter.subject': 'Solicitud de novedades', 'newsletter.body': 'Quiero recibir novedades de Blackhole Systems en este correo: {email}',
        'newsletter.opening': 'ABRIENDO CORREO', 'newsletter.status': 'Tu aplicación de correo se abrirá para confirmar la solicitud.',
        'assistant.unavailable': 'El asistente no está disponible. Podés contactar a Blackhole Systems. ',
        'assistant.whatsapp': 'Abrir WhatsApp', 'assistant.direct': 'Contacto directo disponible',
        'assistant.open': 'Abrir asistente de Blackhole', 'assistant.close': 'Cerrar asistente de Blackhole',
        'qr.unavailable': 'El generador no está disponible. Volvé a cargar la herramienta.', 'qr.characters': '{count} caracteres',
        'qr.type.url': 'URL', 'qr.type.text': 'TEXTO', 'qr.type.whatsapp': 'WHATSAPP', 'qr.type.wifi': 'WIFI',
        'qr.noLogo': 'Sin logo seleccionado', 'qr.sample': 'La vista previa usa contenido de ejemplo hasta que completés el campo.',
        'qr.ready': 'Listo. QR estático generado en tu navegador.', 'qr.large': 'El contenido es demasiado largo para este QR. Reducilo y probá de nuevo.',
        'qr.logoType': 'El logo debe ser una imagen.', 'qr.logoSize': 'El logo es muy pesado. Usá una imagen menor de 2 MB.'
    };
})(window.BlackholeSystems = window.BlackholeSystems || {});

import type { ServiceCategoryItem, TechnicalFieldDefinition } from '@gmt/core';

export const DEFAULT_SERVICE_CATEGORIES: ServiceCategoryItem[] = [
  {
    id: 'cat-srv-mecanica',
    name: 'Ingeniería mecánica',
    slug: 'ingenieria-mecanica',
    order: 1,
    subcategories: [
      { id: 'sub-diseno-maquinaria', name: 'Diseño de maquinaria', slug: 'diseno-de-maquinaria', order: 1 },
      { id: 'sub-cad-3d', name: 'Diseño CAD 3D', slug: 'diseno-cad-3d', order: 2 },
      { id: 'sub-ingenieria-inversa', name: 'Ingeniería inversa', slug: 'ingenieria-inversa', order: 3 },
      { id: 'sub-analisis-simulacion', name: 'Análisis y simulación', slug: 'analisis-y-simulacion', order: 4 },
      { id: 'sub-mecanismos', name: 'Desarrollo de mecanismos', slug: 'desarrollo-de-mecanismos', order: 5 },
      { id: 'sub-dfm', name: 'Diseño para manufactura', slug: 'diseno-para-manufactura', order: 6 },
    ],
  },
  {
    id: 'cat-srv-robotica',
    name: 'Robótica y mecatrónica',
    slug: 'robotica-y-mecatronica',
    order: 2,
    subcategories: [
      { id: 'sub-sistemas-mecatronicos', name: 'Desarrollo de sistemas mecatrónicos', slug: 'desarrollo-de-sistemas-mecatronicos', order: 1 },
      { id: 'sub-integracion-robotica', name: 'Integración robótica', slug: 'integracion-robotica', order: 2 },
      { id: 'sub-electromecanicos', name: 'Sistemas electromecánicos', slug: 'sistemas-electromecanicos', order: 3 },
      { id: 'sub-control-movimiento', name: 'Control de movimiento', slug: 'control-de-movimiento', order: 4 },
    ],
  },
  {
    id: 'cat-srv-automatizacion',
    name: 'Automatización industrial',
    slug: 'automatizacion-industrial',
    order: 3,
    subcategories: [
      { id: 'sub-automatizacion-maq', name: 'Automatización de maquinaria', slug: 'automatizacion-de-maquinaria', order: 1 },
      { id: 'sub-plc-hmi', name: 'Programación PLC y HMI', slug: 'programacion-plc-y-hmi', order: 2 },
      { id: 'sub-tableros-electricos', name: 'Tableros eléctricos', slug: 'tableros-electricos', order: 3 },
      { id: 'sub-control-motores', name: 'Control de motores', slug: 'control-de-motores', order: 4 },
      { id: 'sub-vfd', name: 'Integración de variadores de frecuencia', slug: 'integracion-de-variadores-de-frecuencia', order: 5 },
      { id: 'sub-instrumentacion', name: 'Instrumentación industrial', slug: 'instrumentacion-industrial', order: 6 },
    ],
  },
  {
    id: 'cat-srv-modernizacion',
    name: 'Modernización industrial',
    slug: 'modernizacion-industrial',
    order: 4,
    subcategories: [
      { id: 'sub-retrofit-cnc', name: 'Retrofit CNC', slug: 'retrofit-cnc', order: 1 },
      { id: 'sub-modernizacion-control', name: 'Modernización de sistemas de control', slug: 'modernizacion-de-sistemas-de-control', order: 2 },
      { id: 'sub-migracion-tecnologias', name: 'Migración de tecnologías', slug: 'migracion-de-tecnologias', order: 3 },
      { id: 'sub-recuperacion-maq', name: 'Recuperación de maquinaria', slug: 'recuperacion-de-maquinaria', order: 4 },
    ],
  },
  {
    id: 'cat-srv-embebidos',
    name: 'Sistemas embebidos y electrónica',
    slug: 'sistemas-embebidos-y-electronica',
    order: 5,
    subcategories: [
      { id: 'sub-hardware', name: 'Desarrollo de hardware', slug: 'desarrollo-de-hardware', order: 1 },
      { id: 'sub-firmware', name: 'Desarrollo de firmware', slug: 'desarrollo-de-firmware', order: 2 },
      { id: 'sub-controladores', name: 'Controladores personalizados', slug: 'controladores-personalizados', order: 3 },
      { id: 'sub-sensores-actuadores', name: 'Integración de sensores y actuadores', slug: 'integracion-de-sensores-y-actuadores', order: 4 },
      { id: 'sub-protocolos', name: 'Protocolos industriales', slug: 'protocolos-industriales', order: 5 },
    ],
  },
  {
    id: 'cat-srv-software',
    name: 'Software e integración digital',
    slug: 'software-e-integracion-digital',
    order: 6,
    subcategories: [
      { id: 'sub-apps-industriales', name: 'Aplicaciones industriales', slug: 'aplicaciones-industriales', order: 1 },
      { id: 'sub-supervision', name: 'Interfaces de supervisión', slug: 'interfaces-de-supervision', order: 2 },
      { id: 'sub-iot', name: 'IoT industrial', slug: 'iot-industrial', order: 3 },
      { id: 'sub-telemetria', name: 'Telemetría', slug: 'telemetria', order: 4 },
      { id: 'sub-hw-sw', name: 'Integración hardware-software', slug: 'integracion-hardware-software', order: 5 },
    ],
  },
  {
    id: 'cat-srv-manufactura',
    name: 'Manufactura y prototipado',
    slug: 'manufactura-y-prototipado',
    order: 7,
    subcategories: [
      { id: 'sub-prototipos', name: 'Desarrollo de prototipos', slug: 'desarrollo-de-prototipos', order: 1 },
      { id: 'sub-archivos-fab', name: 'Preparación de archivos para fabricación', slug: 'preparacion-de-archivos-para-fabricacion', order: 2 },
      { id: 'sub-corte-laser', name: 'Diseño para corte láser', slug: 'diseno-para-corte-laser', order: 3 },
      { id: 'sub-integracion-proc', name: 'Integración de procesos de manufactura', slug: 'integracion-de-procesos-de-manufactura', order: 4 },
    ],
  },
];

export const TECHNICAL_FIELD_PRESETS: Record<
  'mecanico' | 'automatizacion' | 'retrofit_cnc' | 'embebidos',
  { label: string; fields: TechnicalFieldDefinition[] }
> = {
  mecanico: {
    label: 'Diseño mecánico',
    fields: [
      { id: 'dimensiones-generales', label: 'Dimensiones aproximadas', type: 'dimension', unit: 'mm', unitOptions: ['mm', 'cm', 'm', 'in'], required: false, order: 1 },
      { id: 'materiales', label: 'Materiales requeridos o sugeridos', type: 'text', required: false, order: 2 },
      { id: 'cargas', label: 'Cargas y esfuerzos esperados', type: 'text', required: false, order: 3 },
      { id: 'condiciones-operacion', label: 'Condiciones de operación', type: 'textarea', description: 'Temperatura, humedad, ambiente, turno continuo, etc.', required: false, order: 4 },
      { id: 'entregables-solicitados', label: 'Entregables requeridos', type: 'multiselect', options: ['Modelo 3D SolidWorks', 'Archivos STEP', 'Planos de taller PDF', 'BOM'], required: false, order: 5 },
    ],
  },
  automatizacion: {
    label: 'Automatización',
    fields: [
      { id: 'tipo-maquina', label: 'Tipo de máquina o estación', type: 'text', required: false, order: 1 },
      { id: 'tension-disponible', label: 'Tensión disponible', type: 'electrical', unit: 'VCA', unitOptions: ['VCA', 'VCD'], required: false, order: 2 },
      { id: 'potencia-aproximada', label: 'Potencia aproximada', type: 'electrical', unit: 'kW', unitOptions: ['W', 'kW', 'HP'], required: false, order: 3 },
      { id: 'sensores-actuadores', label: 'Sensores y actuadores involucrados', type: 'textarea', required: false, order: 4 },
      { id: 'secuencia-operativa', label: 'Secuencia operativa deseada', type: 'textarea', required: false, order: 5 },
    ],
  },
  retrofit_cnc: {
    label: 'Retrofit CNC',
    fields: [
      { id: 'numero-ejes', label: 'Número de ejes', type: 'number', validations: { min: 1, max: 16 }, required: false, order: 1 },
      { id: 'controlador-existente', label: 'Controlador existente', type: 'text', required: false, order: 2 },
      { id: 'servomotores', label: 'Servomotores / accionamientos actuales', type: 'text', required: false, order: 3 },
      { id: 'protocolos', label: 'Protocolos o interfaces', type: 'text', required: false, order: 4 },
      { id: 'funcionalidades-requeridas', label: 'Funcionalidades requeridas', type: 'textarea', required: false, order: 5 },
    ],
  },
  embebidos: {
    label: 'Sistemas embebidos',
    fields: [
      { id: 'alimentacion', label: 'Alimentación eléctrica', type: 'electrical', unit: 'VCD', unitOptions: ['VCD', 'VCA', 'mA'], required: false, order: 1 },
      { id: 'entradas', label: 'Entradas requeridas', type: 'text', description: 'Digitales, analógicas, conteo rápido, etc.', required: false, order: 2 },
      { id: 'salidas', label: 'Salidas requeridas', type: 'text', description: 'Relé, transistor, PWM, 4–20 mA, etc.', required: false, order: 3 },
      { id: 'interfaces-comunicacion', label: 'Interfaces de comunicación', type: 'multiselect', options: ['Modbus RTU/TCP', 'TCP/IP', 'Wi-Fi', 'RS-485', 'CAN', 'UART/SPI/I2C'], required: false, order: 4 },
      { id: 'condiciones-ambientales', label: 'Condiciones ambientales', type: 'textarea', required: false, order: 5 },
    ],
  },
};

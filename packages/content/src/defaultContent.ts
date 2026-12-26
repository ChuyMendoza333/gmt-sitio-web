import type { SiteContent } from '@gmt/core';
import siteContentJson from './site-content.json';

export const GMT_LOGO_URL = '/assets/aistudio/ChatGPT_Image_Dec_2__2025__11_43_18_PM_a268bf32.png';
export const IMG_HERO = '/src/assets/images/hero_industrial_automation_1798185440784.jpg';
export const IMG_CUSTOM_ASSEMBLY = '/src/assets/images/project_custom_machinery_1798185439183.jpg';
export const IMG_CNC = '/src/assets/images/project_cnc_machining_1798185439216.jpg';
export const IMG_PLC = '/src/assets/images/project_plc_retrofit_1798185439691.jpg';
export const IMG_CONVEYOR = '/src/assets/images/catalog_conveyor_system_1798185440157.jpg';
export const IMG_CAD = '/src/assets/images/gallery_engineering_cad_1798185440562.jpg';

/**
 * Fuente única de verdad pública editable mediante GMT Studio:
 * packages/content/src/site-content.json
 */
export const DEFAULT_SITE_CONTENT: SiteContent = siteContentJson as SiteContent;

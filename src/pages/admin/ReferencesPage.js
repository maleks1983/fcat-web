import { jsx as _jsx } from "react/jsx-runtime";
import { SectionsPage } from './AdminPage';
import { REFERENCE_AREA } from './adminNav';
/** Reference data an admin keeps: users, clients, products, operations, firmware, board types. */
export default function ReferencesPage() {
    return _jsx(SectionsPage, { area: REFERENCE_AREA });
}

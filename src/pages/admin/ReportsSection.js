import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button, Card, Group, Loader, Modal, Progress, SimpleGrid, Stack, Table, Text, Title } from '@mantine/core';
import { IconFileSpreadsheet } from '@tabler/icons-react';
import { boardsApi, keys, ordersApi } from '../../api/endpoints';
import { formatNumber } from '../../lib/format';
import { notifyError } from '../../lib/notify';
export function ReportsSection() {
    const monthly = useQuery({
        queryKey: [...keys.orders, 'monthly-product-quantities'],
        queryFn: ordersApi.monthlyProductQuantities,
    });
    const [exporting, setExporting] = useState(false);
    const [product, setProduct] = useState(null);
    const rows = [...(monthly.data ?? [])].sort((a, b) => b.quantity - a.quantity);
    const max = Math.max(1, ...rows.map((row) => row.quantity));
    const total = rows.reduce((sum, row) => sum + row.quantity, 0);
    return (_jsxs(_Fragment, { children: [product && _jsx(ProductOrders, { product: product, onClose: () => setProduct(null) }), _jsxs(SimpleGrid, { cols: { base: 1, md: 2 }, spacing: "lg", children: [_jsxs(Card, { withBorder: true, padding: "lg", children: [_jsxs(Stack, { gap: "xs", mb: "md", children: [_jsx(Title, { order: 4, children: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0438 \u0437\u0430 \u043C\u0456\u0441\u044F\u0446\u044C" }), _jsxs(Text, { size: "sm", c: "dimmed", children: ["\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u0443 \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F\u0445 \u043F\u043E\u0442\u043E\u0447\u043D\u043E\u0433\u043E \u043C\u0456\u0441\u044F\u0446\u044F. \u0423\u0441\u044C\u043E\u0433\u043E: ", formatNumber(total), " \u0448\u0442"] })] }), rows.length === 0 ? (_jsx(Text, { c: "dimmed", size: "sm", children: monthly.isLoading ? 'Завантаження…' : 'Даних немає' })) : (_jsx(Table, { verticalSpacing: 6, children: _jsx(Table.Tbody, { children: rows.map((row) => (_jsxs(Table.Tr, { style: { cursor: 'pointer' }, onClick: () => setProduct(row.productName), title: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0437\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F", children: [_jsx(Table.Td, { w: "45%", children: _jsx(Text, { size: "sm", lineClamp: 1, c: "brand", td: "underline", children: row.productName }) }), _jsx(Table.Td, { children: _jsx(Progress, { value: (row.quantity / max) * 100, size: "lg", radius: "xl" }) }), _jsx(Table.Td, { ta: "right", w: 70, children: _jsx(Text, { size: "sm", fw: 600, children: formatNumber(row.quantity) }) })] }, row.productName))) }) }))] }), _jsx(Stack, { gap: "lg", children: _jsxs(Card, { withBorder: true, padding: "lg", children: [_jsx(Title, { order: 4, mb: 4, children: "\u041F\u0440\u043E\u0448\u0438\u0442\u0456 \u043F\u043B\u0430\u0442\u0438 \u0437\u0430 \u043C\u0456\u0441\u044F\u0446\u044C" }), _jsx(Text, { size: "sm", c: "dimmed", mb: "md", children: "\u0422\u0430\u0431\u043B\u0438\u0446\u044F Excel \u0437 \u0443\u0441\u0456\u043C\u0430 \u043F\u0440\u043E\u0448\u0438\u0442\u0438\u043C\u0438 \u043F\u043B\u0430\u0442\u0430\u043C\u0438 \u043F\u043E\u0442\u043E\u0447\u043D\u043E\u0433\u043E \u043C\u0456\u0441\u044F\u0446\u044F." }), _jsx(Group, { children: _jsx(Button, { leftSection: _jsx(IconFileSpreadsheet, { size: 18 }), loading: exporting, onClick: async () => {
                                            setExporting(true);
                                            try {
                                                await boardsApi.monthlyExportXlsx();
                                            }
                                            catch (error) {
                                                notifyError(error, 'Не вдалося сформувати звіт');
                                            }
                                            finally {
                                                setExporting(false);
                                            }
                                        }, children: "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 .xlsx" }) })] }) })] })] }));
}
/** The orders of this month that contain the product. */
function ProductOrders({ product, onClose }) {
    const orders = useQuery({
        queryKey: [...keys.orders, 'monthly-product-orders', product],
        queryFn: () => ordersApi.monthlyProductOrders(product),
    });
    const total = (orders.data ?? []).reduce((sum, order) => sum + Number(order.quantity), 0);
    return (_jsx(Modal, { opened: true, onClose: onClose, title: `Замовлення: ${product}`, size: "lg", children: orders.isLoading ? (_jsx(Group, { justify: "center", py: "lg", children: _jsx(Loader, {}) })) : orders.data?.length ? (_jsx(Table.ScrollContainer, { minWidth: 0, children: _jsxs(Table, { highlightOnHover: true, verticalSpacing: "xs", className: "fit-table", "data-scroll": true, children: [_jsx(Table.Thead, { children: _jsxs(Table.Tr, { children: [_jsx(Table.Th, { children: "\u041F\u043E\u0441\u0438\u043B\u043A\u0430" }), _jsx(Table.Th, { children: "\u041A\u043E\u043D\u0442\u0440\u0430\u0433\u0435\u043D\u0442" }), _jsx(Table.Th, { children: "\u0422\u0435\u043B\u0435\u0444\u043E\u043D" }), _jsx(Table.Th, { ta: "right", children: "\u041A-\u0441\u0442\u044C" })] }) }), _jsx(Table.Tbody, { children: orders.data.map((order, index) => (_jsxs(Table.Tr, { children: [_jsx(Table.Td, { ff: "monospace", children: order.trackingNumber }), _jsx(Table.Td, { children: order.counterparty ?? '—' }), _jsx(Table.Td, { children: order.phone ?? '—' }), _jsx(Table.Td, { ta: "right", fw: 600, children: formatNumber(Number(order.quantity)) })] }, `${order.trackingNumber}-${index}`))) }), _jsx(Table.Tfoot, { children: _jsxs(Table.Tr, { children: [_jsx(Table.Th, { colSpan: 3, children: "\u0420\u0430\u0437\u043E\u043C" }), _jsx(Table.Th, { ta: "right", children: formatNumber(total) })] }) })] }) })) : (_jsx(Text, { c: "dimmed", size: "sm", children: "\u0417\u0430\u043C\u043E\u0432\u043B\u0435\u043D\u044C \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E" })) }));
}

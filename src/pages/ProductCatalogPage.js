import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, Group, Image, SimpleGrid, Skeleton, Stack, Text, TextInput, } from '@mantine/core';
import { IconDownload, IconFileDescription, IconFileText, IconPlus, IconSearch, IconTemplate, } from '@tabler/icons-react';
import { firmwareApi, keys, productsApi } from '../api/endpoints';
import { PageHeader } from '../components/common';
import { EmptyState } from '../components/Section';
import { matchesSearch } from '../lib/format';
import { notifyError } from '../lib/notify';
import { ProductForm } from './admin/ProductsSection';
const isImage = (url) => Boolean(url && /\.(png|jpe?g|webp|gif|svg)$/i.test(url));
export default function ProductCatalogPage() {
    const products = useQuery({ queryKey: keys.products, queryFn: productsApi.list });
    const firmware = useQuery({ queryKey: keys.firmware, queryFn: firmwareApi.list });
    const [search, setSearch] = useState('');
    const [adding, setAdding] = useState(false);
    const byId = useMemo(() => new Map((firmware.data ?? []).map((fw) => [fw.id, fw])), [firmware.data]);
    const list = useMemo(() => (products.data ?? [])
        .filter((p) => matchesSearch(search, p.name, p.description, p.firmwareName, p.c0FirmwareName, p.g0FirmwareName))
        .sort((a, b) => a.name.localeCompare(b.name, 'uk', { numeric: true })), [products.data, search]);
    return (_jsxs(Stack, { gap: "lg", children: [_jsx(PageHeader, { title: "\u041A\u0430\u0442\u0430\u043B\u043E\u0433 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0456\u0432", description: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0438, \u0457\u0445\u043D\u0456 \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438, \u043A\u043E\u0440\u043F\u0443\u0441\u0438 \u0442\u0430 \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0438", actions: _jsx(Button, { leftSection: _jsx(IconPlus, { size: 16 }), onClick: () => setAdding(true), children: "\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u0440\u043E\u0434\u0443\u043A\u0442" }) }), _jsx(TextInput, { leftSection: _jsx(IconSearch, { size: 16 }), placeholder: "\u041F\u043E\u0448\u0443\u043A \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0443 \u0430\u0431\u043E \u043F\u0440\u043E\u0448\u0438\u0432\u043A\u0438", value: search, onChange: (event) => setSearch(event.currentTarget.value), maw: 420 }), products.isLoading ? (_jsx(SimpleGrid, { cols: { base: 1, sm: 2, lg: 3 }, children: Array.from({ length: 6 }, (_, index) => (_jsx(Skeleton, { height: 220, radius: "lg" }, index))) })) : list.length === 0 ? (_jsx(EmptyState, { icon: _jsx(IconSearch, { size: 28, color: "var(--mantine-color-dimmed)" }), text: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0456\u0432 \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E" })) : (_jsx(SimpleGrid, { cols: { base: 1, sm: 2, lg: 3 }, children: list.map((product) => (_jsx(ProductCard, { product: product, firmware: byId }, product.id))) })), adding && _jsx(ProductForm, { product: null, onClose: () => setAdding(false) })] }));
}
function ProductCard({ product, firmware }) {
    const linked = [
        { label: 'Основна', id: product.firmwareId },
        { label: 'C0', id: product.c0FirmwareId },
        { label: 'G0', id: product.g0FirmwareId },
    ]
        .filter((item, index, all) => item.id && all.findIndex((other) => other.id === item.id) === index)
        .map((item) => ({ ...item, fw: firmware.get(item.id) }))
        .filter((item) => item.fw);
    return (_jsxs(Card, { withBorder: true, radius: "lg", padding: "md", children: [isImage(product.caseViewUrl) && (_jsx(Card.Section, { mb: "sm", children: _jsx(Image, { src: product.caseViewUrl, h: 150, fit: "contain", bg: "var(--mantine-color-default-hover)", alt: "" }) })), _jsxs(Stack, { gap: "xs", h: "100%", children: [_jsx(Text, { fw: 700, lh: 1.3, children: product.name }), product.description && (_jsx(Text, { size: "sm", c: "dimmed", lineClamp: 3, children: product.description })), product.operations.length > 0 && (_jsx(Group, { gap: 4, children: product.operations.map((op) => (_jsx(Badge, { size: "sm", variant: "default", tt: "none", children: op.name }, op.id))) })), _jsx("div", { style: { flex: 1 } }), linked.map(({ label, fw }) => (_jsx(Button, { variant: "light", size: "sm", justify: "space-between", rightSection: _jsx(IconDownload, { size: 16 }), onClick: () => firmwareApi.download(fw).catch((error) => notifyError(error, 'Не вдалося завантажити')), children: _jsxs(Text, { span: true, size: "sm", truncate: true, children: [label, ": ", fw.name] }) }, fw.id))), _jsxs(Group, { gap: "xs", children: [product.caseTemplateUrl && (_jsx(Button, { component: "a", href: product.caseTemplateUrl, download: true, size: "xs", variant: "default", leftSection: _jsx(IconTemplate, { size: 14 }), children: "\u0428\u0430\u0431\u043B\u043E\u043D \u043A\u043E\u0440\u043F\u0443\u0441\u0443" })), product.passportFileUrl && (_jsx(Button, { component: "a", href: product.passportFileUrl, target: "_blank", size: "xs", variant: "default", leftSection: _jsx(IconFileText, { size: 14 }), children: "\u041F\u0430\u0441\u043F\u043E\u0440\u0442" })), product.instructionFileUrl && (_jsx(Button, { component: "a", href: product.instructionFileUrl, target: "_blank", size: "xs", variant: "default", leftSection: _jsx(IconFileDescription, { size: 14 }), children: "\u0406\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0456\u044F" }))] })] })] }));
}

import { useEffect, useState } from "react";
import { Tags, Plus, FolderOpen, RefreshCw, X, Pencil, Trash2 } from "lucide-react";
import categoryService from "../../services/categoryService";
import { useToast } from "../../context/ToastContext";
import {
    PageHeader,
    Button,
    Input,
    SearchInput,
    EmptyState,
    ErrorBanner,
    ConfirmDialog
} from "../../components/ui";

const AdminCategories = () => {
    const toast = useToast();
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [searchTerm, setSearchTerm] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [error, setError] = useState("");

    const loadCategories = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await categoryService.getCategories();
            setCategories(data.categories || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load categories.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadCategories();
    }, []);

    const handleSaveCategory = async (e) => {
        e.preventDefault();
        if (!name.trim()) {
            setError("Please enter a category name.");
            return;
        }

        try {
            setSaving(true);
            setError("");

            if (editingId) {
                await categoryService.updateCategory(editingId, {
                    name: name.trim(),
                    description: description.trim()
                });
                toast.success("Category updated successfully.");
            } else {
                await categoryService.createCategory({
                    name: name.trim(),
                    description: description.trim()
                });
                toast.success("Category created successfully.");
            }

            setName("");
            setDescription("");
            setEditingId(null);
            setShowForm(false);
            await loadCategories();
        } catch (err) {
            setError(err.response?.data?.message || "We couldn't save this category.");
        } finally {
            setSaving(false);
        }
    };

    const startEdit = (category) => {
        setEditingId(category.id);
        setName(category.name);
        setDescription(category.description || "");
        setShowForm(true);
        setError("");
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setSaving(true);
            setError("");
            await categoryService.deleteCategory(deleteTarget.id);
            toast.success("Category deleted.");
            setDeleteTarget(null);
            await loadCategories();
        } catch (err) {
            setError(err.response?.data?.message || "We couldn't delete this category.");
        } finally {
            setSaving(false);
        }
    };

    const filteredCategories = categories.filter((category) =>
        `${category.name} ${category.description || ""}`
            .toLowerCase()
            .includes(searchTerm.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Content Taxonomy"
                title="Course Categories"
                subtitle="Organize courses into clear learning subjects and programming topics."
                actions={
                    <Button
                        onClick={() => {
                            setShowForm(!showForm);
                            setEditingId(null);
                            setName("");
                            setDescription("");
                            setError("");
                        }}
                    >
                        {showForm ? <X size={16} /> : <Plus size={16} />}
                        {showForm ? "Close Form" : "Add Category"}
                    </Button>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} />}

                {showForm && (
                    <form onSubmit={handleSaveCategory} className="rounded-xl border border-slate-300 bg-white p-6">
                        <h2 className="mb-4 text-base font-bold text-slate-900">
                            {editingId ? "Edit Category" : "Create Category"}
                        </h2>
                        <div className="grid gap-4 md:grid-cols-2">
                            <Input
                                id="categoryName"
                                label="Category name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Web Development"
                                maxLength={100}
                                required
                            />
                            <Input
                                id="categoryDescription"
                                label="Description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Optional topic summary"
                            />
                        </div>
                        <div className="mt-4 flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={() => { setShowForm(false); setEditingId(null); }}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" loading={saving}>
                                {editingId ? "Save Changes" : "Create Category"}
                            </Button>
                        </div>
                    </form>
                )}

                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
                    <p className="text-sm font-semibold text-slate-700">
                        {categories.length} {categories.length === 1 ? "category" : "categories"} configured
                    </p>
                    <div className="flex w-full items-center gap-2 sm:w-auto">
                        <SearchInput
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClear={() => setSearchTerm("")}
                            placeholder="Search categories..."
                            className="min-w-0 flex-1 sm:w-64"
                        />
                        <Button variant="outline" onClick={loadCategories} disabled={loading} aria-label="Refresh">
                            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </div>
                </div>

                {loading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                        Loading categories...
                    </div>
                ) : filteredCategories.length === 0 ? (
                    <EmptyState
                        icon={FolderOpen}
                        title={searchTerm ? "No matching categories" : "No categories yet"}
                        description={
                            searchTerm
                                ? "Try a different search keyword."
                                : "Create your first category to classify courses."
                        }
                        action={
                            !searchTerm && (
                                <Button onClick={() => setShowForm(true)}>
                                    <Plus size={15} /> Create First Category
                                </Button>
                            )
                        }
                    />
                ) : (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredCategories.map((category) => (
                            <div
                                key={category.id}
                                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                            >
                                <div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0B1F3A] text-[#FACC15]">
                                            <Tags size={19} />
                                        </div>
                                        <span className="text-xs font-mono text-slate-400">#{category.id}</span>
                                    </div>
                                    <h3 className="mt-4 text-base font-bold text-slate-900">{category.name}</h3>
                                    <p className="mt-1.5 text-sm text-slate-600">
                                        {category.description || "No description provided."}
                                    </p>
                                </div>

                                <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                                    <Button variant="outline" size="sm" onClick={() => startEdit(category)}>
                                        <Pencil size={13} /> Edit
                                    </Button>
                                    <Button variant="dangerOutline" size="sm" onClick={() => setDeleteTarget(category)}>
                                        <Trash2 size={13} /> Delete
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={saving}
                title="Delete Category?"
                confirmLabel="Delete Category"
                message={`Delete category "${deleteTarget?.name}"? Courses assigned to this category will become uncategorized.`}
            />
        </div>
    );
};

export default AdminCategories;

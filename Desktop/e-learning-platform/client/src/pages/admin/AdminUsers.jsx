import { useEffect, useState } from "react";
import { Users, UserPlus, Trash2, Shield, RefreshCw, X } from "lucide-react";
import adminService from "../../services/adminService";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import PasswordField from "../../components/auth/PasswordField";
import PasswordStrengthChecklist from "../../components/auth/PasswordStrengthChecklist";
import { evaluatePasswordPolicy } from "../../utils/passwordPolicy";
import {
    PageHeader,
    Button,
    Input,
    Select,
    SearchInput,
    Badge,
    ErrorBanner,
    ConfirmDialog
} from "../../components/ui";

const AdminUsers = () => {
    const { user: currentUser } = useAuth();
    const toast = useToast();

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState("");
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "instructor"
    });
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const loadUsers = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await adminService.getUsers({ q: search, role: roleFilter });
            setUsers(data.users || []);
        } catch (err) {
            setError(err.response?.data?.message || "Unable to load users.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadUsers();
    }, [search, roleFilter]);

    const passwordPolicy = evaluatePasswordPolicy(form.password, form.confirmPassword);
    const canCreateAccount =
        Boolean(form.name.trim()) &&
        Boolean(form.email.trim()) &&
        passwordPolicy.isValid &&
        passwordPolicy.passwordsMatch;

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setError("");

        if (!passwordPolicy.isValid) {
            setError(passwordPolicy.validationError);
            return;
        }
        if (!passwordPolicy.passwordsMatch) {
            setError("Passwords do not match.");
            return;
        }

        try {
            setSaving(true);
            const res = await adminService.createUser({
                name: form.name,
                email: form.email,
                password: form.password,
                role: form.role
            });
            toast.success(res.message || "User created.");
            setForm({ name: "", email: "", password: "", confirmPassword: "", role: "instructor" });
            setShowForm(false);
            await loadUsers();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to create user.");
        } finally {
            setSaving(false);
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            setError("");
            const res = await adminService.updateUserRole(userId, newRole);
            toast.success(res.message || "User role updated.");
            await loadUsers();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to update role.");
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            setSaving(true);
            setError("");
            const res = await adminService.deleteUser(deleteTarget.id);
            toast.success(res.message || "User deleted.");
            setDeleteTarget(null);
            await loadUsers();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to delete user.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="User Governance"
                title="Manage Users & Roles"
                subtitle="Search accounts by name or email, filter by role, create instructor accounts, and manage access permissions."
                actions={
                    <Button onClick={() => setShowForm(!showForm)}>
                        {showForm ? <X size={16} /> : <UserPlus size={16} />}
                        {showForm ? "Close Form" : "Add User / Instructor"}
                    </Button>
                }
            />

            <div className="mx-auto max-w-7xl space-y-5 px-3.5 sm:px-6 lg:px-8">
                {error && <ErrorBanner message={error} onRetry={loadUsers} />}

                {showForm && (
                    <form onSubmit={handleCreateUser} className="space-y-4 rounded-xl border border-slate-300 bg-white p-6">
                        <h2 className="text-base font-bold text-slate-900">Create New Account</h2>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <Input
                                label="Full name"
                                required
                                placeholder="Full name"
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                            />
                            <Input
                                label="Email"
                                required
                                type="email"
                                placeholder="you@example.com"
                                value={form.email}
                                onChange={(e) => setForm({ ...form, email: e.target.value })}
                            />
                            <Select
                                label="Role"
                                value={form.role}
                                onChange={(e) => setForm({ ...form, role: e.target.value })}
                            >
                                <option value="instructor">Instructor</option>
                                <option value="student">Student</option>
                                <option value="admin">Administrator</option>
                            </Select>
                            <PasswordField
                                id="admin-create-pwd"
                                label="Password"
                                required
                                placeholder="Create strong password"
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                autoComplete="new-password"
                            />
                            <PasswordField
                                id="admin-create-confirm"
                                label="Confirm password"
                                required
                                placeholder="Re-enter password"
                                value={form.confirmPassword}
                                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                                autoComplete="new-password"
                                error={
                                    form.confirmPassword && !passwordPolicy.passwordsMatch
                                        ? "Passwords do not match."
                                        : ""
                                }
                            />
                            <PasswordStrengthChecklist
                                password={form.password}
                                confirmPassword={form.confirmPassword}
                                compact={true}
                            />
                        </div>
                        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
                            <Button type="submit" loading={saving} disabled={!canCreateAccount}>
                                Create Account
                            </Button>
                        </div>
                    </form>
                )}

                <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:p-4">
                    <SearchInput
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        onClear={() => setSearch("")}
                        placeholder="Search users by name or email..."
                        className="w-full min-w-0 sm:min-w-[220px] sm:flex-1"
                    />
                    <div className="flex items-center gap-2.5 sm:contents">
                        <Select
                            aria-label="Filter by role"
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            className="min-w-0 flex-1 sm:w-44 sm:flex-none"
                        >
                            <option value="">All Roles</option>
                            <option value="student">Students</option>
                            <option value="instructor">Instructors</option>
                            <option value="admin">Admins</option>
                        </Select>
                        <Button variant="outline" onClick={loadUsers} aria-label="Refresh users">
                            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
                        </Button>
                    </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="px-5 py-3.5">User</th>
                                    <th className="px-5 py-3.5">Role</th>
                                    <th className="px-5 py-3.5">Activity</th>
                                    <th className="px-5 py-3.5">Joined</th>
                                    <th className="px-5 py-3.5 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={5} className="p-8 text-center text-slate-500">Loading users...</td></tr>
                                ) : users.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-10 text-center text-slate-500">
                                            <Users size={28} className="mx-auto mb-2 text-slate-300" />
                                            No users match your search.
                                        </td>
                                    </tr>
                                ) : (
                                    users.map((u) => (
                                        <tr key={u.id} className="border-b border-slate-100 last:border-0">
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900">{u.name}</span>
                                                    {u.id === currentUser?.id && <Badge variant="primary">You</Badge>}
                                                </div>
                                                <p className="text-xs text-slate-500">{u.email}</p>
                                            </td>
                                            <td className="px-5 py-4">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <Shield size={14} className="text-slate-400" />
                                                    <select
                                                        value={u.role}
                                                        disabled={u.id === currentUser?.id}
                                                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                                                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold capitalize text-slate-700 outline-none focus:border-[#0B1F3A] disabled:opacity-60"
                                                    >
                                                        <option value="student">Student</option>
                                                        <option value="instructor">Instructor</option>
                                                        <option value="admin">Admin</option>
                                                    </select>
                                                </div>
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-600">
                                                {u.role === "instructor"
                                                    ? `${u.courses_created} courses created`
                                                    : u.role === "student"
                                                    ? `${u.enrollments_count} enrollments`
                                                    : "Administrator"}
                                            </td>
                                            <td className="px-5 py-4 text-xs text-slate-500">
                                                {new Date(u.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-5 py-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget(u)}
                                                    disabled={u.id === currentUser?.id}
                                                    title="Delete user"
                                                    className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={confirmDelete}
                loading={saving}
                title="Delete User Account?"
                confirmLabel="Delete User"
                message={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.email})? This action cannot be undone.`}
            />
        </div>
    );
};

export default AdminUsers;

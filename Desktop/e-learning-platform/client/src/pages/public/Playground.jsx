import { ShieldCheck } from "lucide-react";
import CodeEditor from "../../components/editor/CodeEditor";
import { PageHeader, Badge } from "../../components/ui";

const Playground = () => {
    return (
        <div className="min-h-screen bg-slate-50 pb-14">
            <PageHeader
                eyebrow="Practice Lab"
                title="Code Playground"
                subtitle="Write code, run it, and see your results."
                breadcrumbs={[{ label: "Home", to: "/" }, { label: "Code Playground" }]}
                actions={
                    <Badge variant="success" className="px-3 py-1.5">
                        <ShieldCheck size={14} /> Safe Browser Sandbox
                    </Badge>
                }
            />

            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <CodeEditor
                    showExamples={true}
                    autoRun={true}
                    title="HTML, CSS & JavaScript Editor"
                />
            </div>
        </div>
    );
};

export default Playground;

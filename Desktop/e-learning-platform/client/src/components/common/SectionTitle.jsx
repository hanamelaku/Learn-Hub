const SectionTitle = ({ title, description, align = "center" }) => {
    return (
        <div className={`mb-8 text-${align}`}>
            <h2 className="text-3xl font-bold text-slate-900">
                {title}
            </h2>

            {description && (
                <p className="mt-3 text-slate-500">
                    {description}
                </p>
            )}
        </div>
    );
};

export default SectionTitle;
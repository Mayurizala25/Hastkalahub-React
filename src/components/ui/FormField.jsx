import React from "react";

function FormField({
  label,
  error,
  className = "",
  children,
}) {
  return (
    <label className={`ui-field ${className}`.trim()}>
      {label && <span className="ui-field__label">{label}</span>}
      {children}
      {error && <span className="ui-field__error">{error}</span>}
    </label>
  );
}

export default FormField;

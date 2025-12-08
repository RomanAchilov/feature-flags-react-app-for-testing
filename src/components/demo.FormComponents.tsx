import { type ComponentPropsWithoutRef, forwardRef } from "react";

type InputProps = ComponentPropsWithoutRef<"input">;
type SelectProps = ComponentPropsWithoutRef<"select">;
type TextAreaProps = ComponentPropsWithoutRef<"textarea">;
type ButtonProps = ComponentPropsWithoutRef<"button">;

export const TextField = forwardRef<HTMLInputElement, InputProps>(
	(props, ref) => <input ref={ref} {...props} />,
);

TextField.displayName = "TextField";

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
	(props, ref) => <select ref={ref} {...props} />,
);

Select.displayName = "Select";

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
	(props, ref) => <textarea ref={ref} {...props} />,
);

TextArea.displayName = "TextArea";

export const SubscribeButton = forwardRef<HTMLButtonElement, ButtonProps>(
	(props, ref) => <button ref={ref} {...props} />,
);

SubscribeButton.displayName = "SubscribeButton";

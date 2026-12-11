"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    useUpdateProfileMutation,
    useUploadFileMutation,
    type UpdateProfileBody,
} from "@/context/services/authApi";
import { parseApiError } from "@/lib/auth-errors";
import { normalizePhone } from "@/lib/user-session";
import type { AuthUserPhoto } from "@/lib/auth-routing";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/gif"]);

export type EditProfileFormProps = {
    initialFirstName?: string | null;
    initialLastName?: string | null;
    initialEmail?: string | null;
    initialPhone?: string | null;
    initialPhoto?: AuthUserPhoto | null;
    fallbackAvatarUrl?: string;
    onCancel: () => void;
    onSuccess?: () => void;
};

export default function EditProfileForm({
    initialFirstName,
    initialLastName,
    initialEmail,
    initialPhone,
    initialPhoto,
    fallbackAvatarUrl,
    onCancel,
    onSuccess,
}: EditProfileFormProps) {
    const [firstName, setFirstName] = useState(initialFirstName ?? "");
    const [lastName, setLastName] = useState(initialLastName ?? "");
    const [phone, setPhone] = useState(initialPhone ?? "");
    const [email, setEmail] = useState(initialEmail ?? "");
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [removePhoto, setRemovePhoto] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [uploadFile, { isLoading: uploading }] = useUploadFileMutation();
    const [updateProfile, { isLoading: saving }] = useUpdateProfileMutation();
    const busy = uploading || saving;

    useEffect(() => {
        if (!selectedFile) {
            setPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(selectedFile);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [selectedFile]);

    const currentAvatar =
        previewUrl ??
        (!removePhoto ? initialPhoto?.path : null) ??
        fallbackAvatarUrl ??
        null;

    function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
        setError(null);
        const file = event.target.files?.[0];
        if (!file) return;
        if (!ALLOWED_MIME.has(file.type)) {
            setError("Please choose a JPG, PNG, or GIF image.");
            event.target.value = "";
            return;
        }
        if (file.size > MAX_PHOTO_BYTES) {
            setError("Photo must be 5 MB or smaller.");
            event.target.value = "";
            return;
        }
        setSelectedFile(file);
        setRemovePhoto(false);
    }

    async function onSubmit(event: React.FormEvent) {
        event.preventDefault();
        setError(null);
        setSuccessMessage(null);

        const trimmedFirst = firstName.trim();
        const trimmedLast = lastName.trim();
        const trimmedPhone = phone.trim();
        const trimmedEmail = email.trim().toLowerCase();

        if (!trimmedFirst) {
            setError("First name is required.");
            return;
        }

        let normalizedPhone: string | null | undefined;
        if (trimmedPhone) {
            const normalized = normalizePhone(trimmedPhone);
            if (!normalized) {
                setError(
                    "Enter a valid phone number (e.g. 09xxxxxxxx or +2519xxxxxxxx).",
                );
                return;
            }
            normalizedPhone = normalized;
        } else if (initialPhone) {
            normalizedPhone = null;
        }

        const emailChanged =
            Boolean(trimmedEmail) &&
            trimmedEmail !== (initialEmail ?? "").trim().toLowerCase();

        try {
            const payload: UpdateProfileBody = {
                firstName: trimmedFirst,
            };

            if (trimmedLast) {
                payload.lastName = trimmedLast;
            }

            if (normalizedPhone !== undefined) {
                payload.phone = normalizedPhone;
            }

            if (emailChanged) {
                payload.email = trimmedEmail;
            }

            if (selectedFile) {
                const formData = new FormData();
                formData.append("file", selectedFile);
                const uploaded = await uploadFile(formData).unwrap();
                payload.photo = { id: uploaded.file.id };
            } else if (removePhoto && initialPhoto) {
                payload.photo = null;
            }

            await updateProfile(payload).unwrap();
            setSelectedFile(null);
            setSuccessMessage(
                emailChanged
                    ? "Profile updated. Check your new email inbox to confirm your email change."
                    : "Profile updated successfully.",
            );
        } catch (err) {
            setError(parseApiError(err, "Could not update profile."));
        }
    }

    if (successMessage) {
        return (
            <div className="mt-4 space-y-4">
                <p className="rounded-[15px] border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-[13px] text-emerald-600 dark:text-emerald-400">
                    {successMessage}
                </p>
                <Button
                    type="button"
                    className="w-full sm:w-auto"
                    onClick={onSuccess ?? onCancel}
                >
                    Done
                </Button>
            </div>
        );
    }

    return (
        <form onSubmit={onSubmit} className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-4">
                {currentAvatar ? (
                    <img
                        src={currentAvatar}
                        alt="Profile avatar preview"
                        className="h-16 w-16 rounded-2xl border border-border object-cover bg-sunrise-coral/10"
                    />
                ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted text-[13px] font-semibold text-muted-foreground">
                        {trimmedInitials(firstName, lastName)}
                    </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/gif"
                        onChange={handleFileChange}
                        className="hidden"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Camera className="mr-1.5 h-3.5 w-3.5" />
                        {selectedFile ? "Change photo" : "Upload photo"}
                    </Button>
                    {(initialPhoto && !removePhoto) || selectedFile ? (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                                setSelectedFile(null);
                                setRemovePhoto(true);
                                if (fileInputRef.current)
                                    fileInputRef.current.value = "";
                            }}
                        >
                            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                            Remove
                        </Button>
                    ) : null}
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="edit-profile-first-name">First name</Label>
                    <Input
                        id="edit-profile-first-name"
                        value={firstName}
                        onChange={e => setFirstName(e.target.value)}
                        className="h-11 rounded-[15px]"
                        autoComplete="given-name"
                        disabled={busy}
                        required
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="edit-profile-last-name">Last name</Label>
                    <Input
                        id="edit-profile-last-name"
                        value={lastName}
                        onChange={e => setLastName(e.target.value)}
                        className="h-11 rounded-[15px]"
                        autoComplete="family-name"
                        disabled={busy}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="edit-profile-phone">Phone number</Label>
                    <Input
                        id="edit-profile-phone"
                        type="tel"
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="09xxxxxxxx or +2519xxxxxxxx"
                        className="h-11 rounded-[15px]"
                        autoComplete="tel"
                        disabled={busy}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="edit-profile-email">Email</Label>
                    <Input
                        id="edit-profile-email"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        className="h-11 rounded-[15px]"
                        autoComplete="email"
                        disabled={busy}
                    />
                </div>
            </div>

            {email.trim().toLowerCase() !==
                (initialEmail ?? "").trim().toLowerCase() && email.trim() ? (
                <p className="text-[12px] text-muted-foreground">
                    Changing your email sends a confirmation link to the new
                    address. Your email updates after confirmation.
                </p>
            ) : null}

            {error ? (
                <p className="rounded-[15px] border border-border bg-muted px-4 py-3 text-[13px]">
                    {error}
                </p>
            ) : null}

            <div className="flex flex-wrap gap-3">
                <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={onCancel}
                >
                    Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                    {uploading
                        ? "Uploading…"
                        : saving
                          ? "Saving…"
                          : "Save changes"}
                </Button>
            </div>
        </form>
    );
}

function trimmedInitials(first: string, last: string) {
    const f = first.trim()[0] ?? "";
    const l = last.trim()[0] ?? "";
    return (f + l).toUpperCase() || "U";
}

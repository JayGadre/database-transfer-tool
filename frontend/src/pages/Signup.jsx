import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { register } from "../services/api";
import { Card, CardContent } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { UserPlus } from "lucide-react";

export default function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await register(email, password);
      alert("Registration successful! Please login.");
      navigate("/");
    } catch (error) {
      alert(
        "Registration failed: " +
          (error.response?.data?.detail || error.message)
      );
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-black px-4">
      <Card className="w-full max-w-md bg-slate-900/60 border border-slate-800 backdrop-blur-xl shadow-2xl rounded-2xl">
        <CardContent className="p-8">
          {/* HEADER */}
          <div className="flex flex-col items-center gap-3 mb-8">
            <UserPlus className="w-12 h-12 text-emerald-400 drop-shadow" />
            <h2 className="text-3xl font-bold text-gray-100 tracking-tight">
              Create Account
            </h2>
            <p className="text-gray-400 text-sm">
              Sign up to start using GitDB
            </p>
          </div>

          {/* FORM */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email */}
            <div className="space-y-1">
              <Label className="text-gray-200">Email</Label>
              <Input
                type="email"
                value={email}
                placeholder="example@mail.com"
                onChange={(e) => setEmail(e.target.value)}
                required
                className="bg-slate-800/70 border-slate-700 text-gray-100 placeholder-gray-400"
              />
            </div>

            {/* Password */}
            <div className="space-y-1">
              <Label className="text-gray-200">Password</Label>
              <Input
                type="password"
                value={password}
                placeholder="••••••••"
                onChange={(e) => setPassword(e.target.value)}
                required
                className="bg-slate-800/70 border-slate-700 text-gray-100 placeholder-gray-400"
              />
            </div>

            {/* Signup Button */}
            <Button
              type="submit"
              className="w-full text-md py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-semibold rounded-lg shadow-lg shadow-emerald-500/20 transition-all"
            >
              Sign Up
            </Button>

            {/* Switch to Login */}
            <div className="text-center text-sm text-gray-400">
              <span>Already have an account? </span>
              <Link
                to="/login"
                className="text-emerald-400 hover:underline font-medium"
              >
                Login
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

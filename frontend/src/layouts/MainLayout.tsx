import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";
import Footer from "../components/layout/Footer";


export default function MainLayout() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col">
      <Navbar />

      <main className="flex-1 overflow-x-clip">
        <div className="mx-auto w-full max-w-[88rem] px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>

      <Footer />
    </div>
  );
}
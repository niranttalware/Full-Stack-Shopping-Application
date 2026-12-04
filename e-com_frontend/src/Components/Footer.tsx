import React from "react";
import { Link } from "react-router-dom";
import logo from "../assets/shopping-icon-1.webp";
import FacebookIcon from "../assets/svg/FacebookIcon";
import InstagramIcon from "../assets/svg/InstagramIcon";
import TwitterIcon from "../assets/svg/TwitterIcon";
import VisaIcon from "../assets/svg/VisaIcon";
import MasterCardIcon from "../assets/svg/MasterCardIcon";
import UpiIcon from "../assets/svg/UpiIcon";

/* ------------ Footer Component ------------ */
const Footer: React.FC = () => {
  const topCategories = [
    { name: "Electronics", to: "/main/Electronics" },
    { name: "MensWear", to: "/main/MensWear" },
  ];

  return (
    <footer className="mt-8 md:mt-12 bg-gray-900 text-gray-100">
      <div className="max-w-7xl mx-auto px-4 md:px-10 py-6 md:py-8 grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-6">
        {/* Brand */}
        <div className="md:col-span-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center">
              <img
                src={logo}
                alt="logo"
                className="w-10 h-10 object-contain drop-shadow-md mt-1"
              />
            </div>
            <div>
              <h3 className="text-xl font-bold">ShopHub</h3>
              <p className="text-sm text-gray-300">
                Quality products. Trusted delivery.
              </p>
            </div>
          </Link>

          <p className="mt-4 text-gray-400 text-sm">
            Email:{" "}
            <a
              href="mailto:support@shophub.com"
              className="hover:underline text-indigo-300"
            >
              support@shophub.com
            </a>
          </p>

          {/* Social */}
          <div className="flex gap-4 mt-4">
            <FacebookIcon />
            <InstagramIcon />
            <TwitterIcon />
          </div>
        </div>

        {/* Links */}
        <nav className="md:col-span-5 grid grid-cols-3 gap-2 sm:gap-6">
          <div>
            <h4 className="font-semibold mb-3">Shop</h4>
            <ul className="text-sm text-gray-400 space-y-2">
              {topCategories.map((c) => (
                <li key={c.name}>
                  <Link to={c.to} className="hover:underline">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-3">Support</h4>
            <ul className="text-sm text-gray-400 space-y-2">
              <li>
                <Link to="/help" className="hover:underline">
                  Help Center
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="hover:underline">
                  Shipping
                </Link>
              </li>
              <li>
                <Link to="/returns" className="hover:underline">
                  Returns
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-3">Policies</h4>
            <ul className="text-sm text-gray-400 space-y-2">
              <li>
                <Link to="/privacy" className="hover:underline">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:underline">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/refund" className="hover:underline">
                  Refund Policy
                </Link>
              </li>
            </ul>
          </div>
        </nav>

        {/* Payments */}
        <div className="md:col-span-3 flex flex-col justify-start">
          <h4 className="font-semibold mb-3">We Accept</h4>
          <div className="flex items-center gap-3">
            <VisaIcon />
            <MasterCardIcon />
            <UpiIcon />
          </div>
        </div>
      </div>

      <div className="text-sm text-gray-400 py-4 text-center mt-[-30px]">
        © {new Date().getFullYear()} ShopHub — All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;

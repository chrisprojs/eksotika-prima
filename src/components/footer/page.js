'use client';
import React, { useEffect, useState } from "react";
import "./page.css";
import { ContactInformation, formatPhoneNumber } from "@/data/ContactInformation";
import Image from "next/image";
import Reminder from "../reminder/page";
import { usePathname } from "next/navigation";
import { getLocaleFromPathname, getTranslations } from "@/lib/i18n";

function Footer() {
  const [isFooterPositioned, setIsFooterPositioned] = useState(false);
  const pathname = usePathname() || "/";
  const locale = getLocaleFromPathname(pathname);
  const text = getTranslations(locale).footer;

  useEffect(() => {
    const handleScroll = () => {
      const footerElement = document.querySelector('.footer');
      if (!footerElement) return;
      const rect = footerElement.getBoundingClientRect();
      const isInView = rect.top < window.innerHeight - 150 && rect.bottom >= 0;

      setIsFooterPositioned(isInView);
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <>
      <div className="footer">
        <div className="footer-box">
          <div className="footer-content">
            <div className="footer-brand">
              <p className="footer-brand-name">{text.copyright}</p>
              <p className="footer-address">
                <span className="footer-address-label">{text.addressLabel}</span>
                {text.address}
              </p>
            </div>

            <div className="footer-contact">
              <p className="footer-contact-heading">{text.contactUs}</p>
              <a href={`https://wa.me/${ContactInformation.whatsappNumber}`} target="_blank" rel="noreferrer" className="icon-text">
                <p className="footer-icon-text">
                  <Image src="/asset/whatsapp-logo.png" alt="WhatsApp" className="icon-image" width={30} height={30}/>
                  <span className="footer-phonenumber">{formatPhoneNumber(ContactInformation.whatsappNumber)} &#40;{ContactInformation.phoneNumberOwner}&#41;</span>
                </p>
              </a>
              <div className="footer-marketplaces" aria-label={text.contactUs}>
                <a href={ContactInformation.tokopediaLink} target="_blank" rel="noreferrer" className="icon-logo">
                  <Image src="/asset/ecommerce/tokopedia-logo.png" alt="Tokopedia" className="icon-image" width={30} height={30}/>
                </a>
                <a href={ContactInformation.shopeeLink} target="_blank" rel="noreferrer" className="icon-logo">
                  <Image src="/asset/ecommerce/shopee-logo.png" alt="Shopee" className="icon-image" width={30} height={30}/>
                </a>
                <a href={ContactInformation.blibliLink} target="_blank" rel="noreferrer" className="icon-logo">
                  <Image src="/asset/ecommerce/blibli-logo.png" alt="Blibli" className="icon-image" width={30} height={30}/>
                </a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <span>&copy; {new Date().getFullYear()} {text.copyright}</span>
          </div>
        </div>
      </div>
      <div className={`footer-reminder ${!isFooterPositioned ? 'visible' : ''}`}>
        <Reminder />
      </div>
    </>
  );
}

export default Footer;
import React, { useState } from 'react';
import styled from 'styled-components';

// Container principal avec layout côte à côte
const AppContainer = styled.div`
  display: flex;
  max-width: 1200px;
  margin: 0 auto;
  gap: 20px;
  padding: 20px;
  
  @media (max-width: 768px) {
    flex-direction: column;
  }
  
  @media print {
    display: block;
  }
`;

// Panel de contrôles à gauche
const ControlPanel = styled.div`
  flex: 1;
  min-width: 300px;
  max-width: 400px;
  
  @media print {
    display: none;
  }
`;

// Container de l'étiquette à droite
const TagDisplayContainer = styled.div`
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: flex-start;
`;

const PriceTagContainer = styled.div`
  max-width: 300px;
  width: 100%;
  background: white;
  border: 2px solid #333;
  font-family: 'Courier New', monospace;
  padding: 0;
  overflow: hidden;
  box-shadow: 0 4px 8px rgba(0,0,0,0.1);
  
  @media print {
    margin: 0;
    border: 1px solid #000;
    page-break-inside: avoid;
    width: 58mm;
    max-width: 58mm;
    box-shadow: none;
  }
`;

// Sections du panel de contrôle
const ControlSection = styled.div`
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  margin-bottom: 20px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
`;

const SectionHeader = styled.div`
  background: #f8f9fa;
  padding: 12px 16px;
  border-bottom: 1px solid #ddd;
  font-weight: bold;
  color: #333;
  font-size: 14px;
`;

const SectionContent = styled.div`
  padding: 16px;
`;

const ManualForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const ManualInput = styled.input`
  padding: 8px 12px;
  font-size: 14px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  transition: border-color 0.2s;
  
  &:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
  }
`;

const ManualLabel = styled.label`
  font-size: 12px;
  font-weight: bold;
  color: #333;
  margin-bottom: 4px;
`;

const SelectorDropdown = styled.select`
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-family: 'Courier New', monospace;
  font-size: 14px;
  transition: border-color 0.2s;
  
  &:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
  }
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
`;

const Button = styled.button`
  border: none;
  padding: 10px 16px;
  font-size: 14px;
  border-radius: 4px;
  cursor: pointer;
  font-family: 'Courier New', monospace;
  font-weight: bold;
  transition: all 0.2s;
  flex: 1;
  min-width: 120px;
  
  &:hover {
    transform: translateY(-1px);
  }
  
  &:active {
    transform: translateY(1px);
  }
`;

const PrintButton = styled(Button)`
  background: #667eea;
  color: white;
  
  &:hover {
    background: #5a6fd8;
  }
`;

const SelectButton = styled(Button)`
  background: #ff9800;
  color: white;
  
  &:hover {
    background: #e68900;
  }
`;

const ClearButton = styled(Button)`
  background: #dc3545;
  color: white;
  
  &:hover {
    background: #c82333;
  }
`;

// Composants de l'étiquette (inchangés)
const TagHeader = styled.div`
  background: #000;
  color: white;
  padding: 8px;
  text-align: center;
  border-bottom: 2px solid #333;
`;

const StoreName = styled.div`
  font-size: 16px;
  font-weight: bold;
  margin-bottom: 2px;
`;

const Category = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1px;
`;

const ProductSection = styled.div`
  padding: 10px 8px;
  border-bottom: 1px dashed #ccc;
`;

const Brand = styled.div`
  font-size: 10px;
  color: #666;
  text-transform: uppercase;
  margin-bottom: 2px;
`;

const ProductName = styled.div`
  font-size: 14px;
  font-weight: bold;
  line-height: 1.2;
  margin-bottom: 5px;
`;

const PriceSection = styled.div`
  padding: 12px 8px;
  text-align: center;
  border-bottom: 2px solid #333;
  background-color: #f9f9f9;
`;

const DiscountPrice = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
`;

const OriginalPrice = styled.div`
  font-size: 12px;
  text-decoration: line-through;
  color: #999;
`;

const CurrentPrice = styled.div`
  font-size: 24px;
  font-weight: bold;
  color: #d32f2f;
`;

const Savings = styled.div`
  background: #d32f2f;
  color: white;
  padding: 2px 8px;
  font-size: 10px;
  font-weight: bold;
  border-radius: 4px;
  text-transform: uppercase;
`;

const RegularPrice = styled.div`
  font-size: 28px;
  font-weight: bold;
  color: #333;
`;

const Unit = styled.div`
  font-size: 11px;
  color: #666;
  margin-top: 4px;
  text-transform: lowercase;
`;

const BarcodeSection = styled.div`
  padding: 10px 8px;
  text-align: center;
  border-bottom: 1px solid #ccc;
`;

const BarcodeDisplay = styled.div`
  display: flex;
  justify-content: center;
  align-items: end;
  height: 40px;
  margin-bottom: 5px;
  background: white;
  border: 1px solid #ddd;
  padding: 5px;
`;

const Bar = styled.div`
  background: #000;
  margin: 0 1px;
  
  &.thick {
    width: 3px;
    height: 30px;
  }
  
  &.thin {
    width: 1px;
    height: 25px;
  }
`;

const BarcodeNumber = styled.div`
  font-size: 10px;
  font-family: 'Courier New', monospace;
  color: #333;
  letter-spacing: 1px;
`;

const TagFooter = styled.div`
  padding: 8px;
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  color: #666;
  background-color: #f5f5f5;
`;

const PromoTag = styled.div`
  position: absolute;
  top: 10px;
  right: 10px;
  background: #ff9800;
  color: white;
  padding: 3px 12px;
  font-size: 12px;
  font-weight: bold;
  border-radius: 6px;
  box-shadow: 0 2px 6px rgba(0,0,0,0.12);
  z-index: 2;
  text-transform: uppercase;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: #888;
  font-style: italic;
`;

const ToggleSection = styled.div`
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
`;

const ToggleButton = styled.button`
  flex: 1;
  padding: 8px 12px;
  border: 2px solid #ddd;
  background: ${props => props.active ? '#667eea' : 'white'};
  color: ${props => props.active ? 'white' : '#333'};
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
  font-weight: bold;
  transition: all 0.2s;
  
  &:hover {
    border-color: #667eea;
  }
`;

const PriceTagGenerator = ({ product }) => {
  const [selectedProductIndex, setSelectedProductIndex] = useState(0);
  const [activeTab, setActiveTab] = useState('manual'); // 'manual' ou 'preset'

  // État pour la modification manuelle
  const [manual, setManual] = useState({
    name: '',
    brand: '',
    price: '',
    unit: '',
    barcode: '',
    category: '',
    discountOriginal: '',
    discountSavings: ''
  });

  // Mock supermarket products data
  const products = [
    {
      id: 1,
      name: "Organic Bananas",
      brand: "Fresh & Natural",
      price: 2.49,
      unit: "per lb",
      barcode: "1234567890123",
      category: "Produce",
      discount: null
    },
    {
      id: 2,
      name: "Whole Milk",
      brand: "Dairy Fresh",
      price: 3.99,
      unit: "per gallon",
      barcode: "2345678901234",
      category: "Dairy",
      discount: { original: 4.49, savings: 0.50 }
    },
    {
      id: 3,
      name: "Sourdough Bread",
      brand: "Artisan Bakery",
      price: 4.79,
      unit: "per loaf",
      barcode: "3456789012345",
      category: "Bakery",
      discount: null
    },
    {
      id: 4,
      name: "Ground Beef 80/20",
      brand: "Premium Meat Co.",
      price: 5.99,
      unit: "per lb",
      barcode: "4567890123456",
      category: "Meat",
      discount: { original: 6.99, savings: 1.00 }
    },
    {
      id: 5,
      name: "Roma Tomatoes",
      brand: "Garden Fresh",
      price: 1.99,
      unit: "per lb",
      barcode: "5678901234567",
      category: "Produce",
      discount: null
    },
    {
      id: 6,
      name: "Cheerios Cereal",
      brand: "General Mills",
      price: 4.29,
      unit: "per box",
      barcode: "6789012345678",
      category: "Cereal",
      discount: { original: 5.29, savings: 1.00 }
    },
    {
      id: 7,
      name: "Greek Yogurt",
      brand: "Mountain High",
      price: 1.49,
      unit: "per container",
      barcode: "7890123456789",
      category: "Dairy",
      discount: null
    },
    {
      id: 8,
      name: "Salmon Fillet",
      brand: "Ocean Fresh",
      price: 12.99,
      unit: "per lb",
      barcode: "8901234567890",
      category: "Seafood",
      discount: { original: 14.99, savings: 2.00 }
    }
  ];

  const generateBarcode = (code) => {
    if (!code) return null;
    
    return code.split('').map((digit, index) => (
      <Bar 
        key={index} 
        className={parseInt(digit) % 2 === 0 ? 'thick' : 'thin'}
      />
    ));
  };

  // Détermination du produit à afficher
  const manualFilled = manual.name || manual.price || manual.barcode;
  const displayProduct = manualFilled && activeTab === 'manual'
    ? {
        name: manual.name,
        brand: manual.brand,
        price: manual.price,
        unit: manual.unit,
        barcode: manual.barcode,
        category: manual.category,
        discount: manual.discountOriginal && manual.discountSavings
          ? {
              original: manual.discountOriginal,
              savings: manual.discountSavings
            }
          : null
      }
    : (product || products[selectedProductIndex]);

  const priceTagRef = React.useRef(null);

  const handleSelectTag = () => {
    if (priceTagRef.current) {
      const range = document.createRange();
      range.selectNodeContents(priceTagRef.current);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    }
  };

  const clearManualForm = () => {
    setManual({
      name: '',
      brand: '',
      price: '',
      unit: '',
      barcode: '',
      category: '',
      discountOriginal: '',
      discountSavings: ''
    });
  };

  if (!displayProduct) {
    return (
      <AppContainer>
        <EmptyState>
          <h3>No Product Selected</h3>
          <p>Please select a product to generate a price tag.</p>
        </EmptyState>
      </AppContainer>
    );
  }

  return (
    <AppContainer>
      {/* Panel de contrôles */}
      <ControlPanel>
        {/* Sélection du mode */}
        <ControlSection>
          <SectionHeader>Mode de saisie</SectionHeader>
          <SectionContent>
            <ToggleSection>
              <ToggleButton 
                active={activeTab === 'manual'}
                onClick={() => setActiveTab('manual')}
              >
                Saisie manuelle
              </ToggleButton>
              <ToggleButton 
                active={activeTab === 'preset'}
                onClick={() => setActiveTab('preset')}
              >
                Produits prédéfinis
              </ToggleButton>
            </ToggleSection>
          </SectionContent>
        </ControlSection>

        {/* Formulaire manuel */}
        {activeTab === 'manual' && (
          <ControlSection>
            <SectionHeader>Informations produit</SectionHeader>
            <SectionContent>
              <ManualForm onSubmit={e => e.preventDefault()}>
                <ManualLabel>Nom du produit</ManualLabel>
                <ManualInput
                  type="text"
                  value={manual.name}
                  onChange={e => setManual({ ...manual, name: e.target.value })}
                  placeholder="Nom du produit"
                />
                
                <ManualLabel>Marque</ManualLabel>
                <ManualInput
                  type="text"
                  value={manual.brand}
                  onChange={e => setManual({ ...manual, brand: e.target.value })}
                  placeholder="Marque"
                />
                
                <ManualLabel>Prix</ManualLabel>
                <ManualInput
                  type="number"
                  step="0.01"
                  value={manual.price}
                  onChange={e => setManual({ ...manual, price: e.target.value })}
                  placeholder="Prix"
                />
                
                <ManualLabel>Unité</ManualLabel>
                <ManualInput
                  type="text"
                  value={manual.unit}
                  onChange={e => setManual({ ...manual, unit: e.target.value })}
                  placeholder="par kg, par pièce, etc."
                />
                
                <ManualLabel>Code-barres</ManualLabel>
                <ManualInput
                  type="text"
                  value={manual.barcode}
                  onChange={e => setManual({ ...manual, barcode: e.target.value })}
                  placeholder="Code-barres"
                />
                
                <ManualLabel>Catégorie</ManualLabel>
                <ManualInput
                  type="text"
                  value={manual.category}
                  onChange={e => setManual({ ...manual, category: e.target.value })}
                  placeholder="Catégorie"
                />
              </ManualForm>
            </SectionContent>
          </ControlSection>
        )}

        {/* Section promotion (pour manuel) */}
        {activeTab === 'manual' && (
          <ControlSection>
            <SectionHeader>Promotion (optionnel)</SectionHeader>
            <SectionContent>
              <ManualForm onSubmit={e => e.preventDefault()}>
                <ManualLabel>Prix original</ManualLabel>
                <ManualInput
                  type="number"
                  step="0.01"
                  value={manual.discountOriginal}
                  onChange={e => setManual({ ...manual, discountOriginal: e.target.value })}
                  placeholder="Prix avant promotion"
                />
                
                <ManualLabel>Économies</ManualLabel>
                <ManualInput
                  type="number"
                  step="0.01"
                  value={manual.discountSavings}
                  onChange={e => setManual({ ...manual, discountSavings: e.target.value })}
                  placeholder="Montant économisé"
                />
              </ManualForm>
            </SectionContent>
          </ControlSection>
        )}

        {/* Sélecteur de produits prédéfinis */}
        {activeTab === 'preset' && (
          <ControlSection>
            <SectionHeader>Sélectionner un produit</SectionHeader>
            <SectionContent>
              <ManualLabel htmlFor="product-select">Produit :</ManualLabel>
              <SelectorDropdown 
                id="product-select"
                value={selectedProductIndex}
                onChange={(e) => setSelectedProductIndex(parseInt(e.target.value))}
              >
                {products.map((prod, index) => (
                  <option key={prod.id} value={index}>
                    {prod.name} - {prod.brand}
                  </option>
                ))}
              </SelectorDropdown>
            </SectionContent>
          </ControlSection>
        )}

        {/* Actions */}
        <ControlSection>
          <SectionHeader>Actions</SectionHeader>
          <SectionContent>
            <ActionButtons>
              <SelectButton onClick={handleSelectTag}>
                Sélectionner
              </SelectButton>
              <PrintButton onClick={() => window.print()}>
                🖨️ Imprimer
              </PrintButton>
              {activeTab === 'manual' && (
                <ClearButton onClick={clearManualForm}>
                  Effacer
                </ClearButton>
              )}
            </ActionButtons>
          </SectionContent>
        </ControlSection>
      </ControlPanel>

      {/* Affichage de l'étiquette */}
      <TagDisplayContainer>
        <PriceTagContainer ref={priceTagRef} style={{ position: 'relative' }}>
          {/* Promo Tag */}
          {displayProduct.discount && (
            <PromoTag>Promo</PromoTag>
          )}

          {/* Price Tag */}
          <TagHeader>
            <StoreName>MegaMarket</StoreName>
            <Category>
              {displayProduct.category || displayProduct.product_category || 'General'}
            </Category>
          </TagHeader>

          <ProductSection>
            <Brand>
              {displayProduct.brand || displayProduct.brands || ''}
            </Brand>
            <ProductName>
              {displayProduct.product_name || displayProduct.name || 'Product'}
            </ProductName>
          </ProductSection>

          <PriceSection>
            {displayProduct.discount ? (
              <DiscountPrice>
                <OriginalPrice>
                  Was: €{displayProduct.discount.original}
                </OriginalPrice>
                <CurrentPrice>
                  €{displayProduct.price}
                </CurrentPrice>
                <Savings>
                  Save €{displayProduct.discount.savings}
                </Savings>
              </DiscountPrice>
            ) : (
              <>
                <RegularPrice>
                  {displayProduct.price !== undefined 
                    ? `${displayProduct.price}€` 
                    : 'Price N/A'
                  }
                </RegularPrice>
              </>
            )}
            <Unit>
              {displayProduct.unit || displayProduct.unit_name || ''}
            </Unit>
          </PriceSection>

          <BarcodeSection>
            <BarcodeDisplay>
              {displayProduct.barcode && generateBarcode(displayProduct.barcode)}
            </BarcodeDisplay>
            <BarcodeNumber>
              {displayProduct.barcode || 'No Barcode'}
            </BarcodeNumber>
          </BarcodeSection>

          <TagFooter>
            <div>Valid: {new Date().toLocaleDateString()}</div>
            <div>ID: {displayProduct.id || displayProduct.barcode || 'N/A'}</div>
          </TagFooter>
        </PriceTagContainer>
      </TagDisplayContainer>
    </AppContainer>
  );
};

export default PriceTagGenerator;
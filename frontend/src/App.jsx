import React, { useState, useEffect } from 'react';

const API_BASE = '/api';

// --- CUSTOMIZE YOUR CATEGORIES HERE ---
const CATEGORIES = [
    'Academic Books & Notes',
    'Electronics & Gadgets',
    'Hostel Essentials',
    'Lab Tools',
    'Miscellaneous',
];

export default function App() {
    const [items, setItems] = useState([]);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('All');
    const [showAddModal, setShowAddModal] = useState(false);
    const [reserveItem, setReserveItem] = useState(null);

    // New item form state
    const [newTitle, setNewTitle] = useState('');
    const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
    const [newPrice, setNewPrice] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newFile, setNewFile] = useState(null);

    // Reserve form state
    const [buyerName, setBuyerName] = useState('');
    const [buyerContact, setBuyerContact] = useState('');

    // Fetch Items from Backend
    const fetchItems = async () => {
        try {
            const res = await fetch(`${API_BASE}/items?category=${encodeURIComponent(category)}&search=${encodeURIComponent(search)}`);
            const data = await res.json();
            setItems(data);
        } catch (err) {
            console.error('Error fetching marketplace items:', err);
        }
    };

    useEffect(() => {
        fetchItems();
    }, [category, search]);

    // Handle Create Listing
    const handleCreateListing = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        formData.append('title', newTitle);
        formData.append('category', newCategory);
        formData.append('price', newPrice);
        formData.append('description', newDesc);
        if (newFile) formData.append('image', newFile);

        try {
            const res = await fetch(`${API_BASE}/items`, {
                method: 'POST',
                body: formData,
            });

            if (res.ok) {
                setShowAddModal(false);
                setNewTitle('');
                setNewCategory(CATEGORIES[0]);
                setNewPrice('');
                setNewDesc('');
                setNewFile(null);
                fetchItems();
            } else {
                alert('Failed to publish item.');
            }
        } catch (err) {
            console.error('Listing error:', err);
        }
    };

    // Handle Reserve Item
    const handleReserve = async (e) => {
        e.preventDefault();
        if (!reserveItem) return;

        try {
            const res = await fetch(`${API_BASE}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    itemId: reserveItem._id,
                    buyerName,
                    buyerContact,
                }),
            });

            if (res.ok) {
                alert(`Successfully reserved "${reserveItem.title}"!`);
                setReserveItem(null);
                setBuyerName('');
                setBuyerContact('');
                fetchItems();
            } else {
                const error = await res.json();
                alert(error.error || 'Failed to reserve item.');
            }
        } catch (err) {
            console.error('Reservation error:', err);
        }
    };

    return (
        <div>
            {/* Top Header */}
            <header className="header">
                <div className="logo">UniTrade</div>
                <button className="btn-primary" onClick={() => setShowAddModal(true)}>
                    + List an Item
                </button>
            </header>

            {/* Main Container */}
            <div className="container">
                {/* Search & Category Filter Controls */}
                <div className="controls-bar">
                    <input
                        type="text"
                        className="search-input"
                        placeholder="Search books, cycles, drafters, gadgets..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <select
                        className="category-select"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                    >
                        <option value="All">All Categories</option>
                        {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                                {cat}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Product Cards Grid */}
                {items.length === 0 ? (
                    <div className="empty-state">No listings found matching your search.</div>
                ) : (
                    <div className="product-grid">
                        {items.map((item) => (
                            <div key={item._id} className="product-card">
                                <div className="card-image-wrap">
                                    <img src={item.imageUrl} alt={item.title} className="card-image" />
                                </div>
                                <div className="card-body">
                                    <span className="card-category">{item.category}</span>
                                    <h3 className="card-title">{item.title}</h3>
                                    <p className="card-desc">{item.description}</p>
                                    <div className="card-footer">
                                        {/* Formatted in Indian Rupee format (e.g. ₹1,200) */}
                                        <span className="card-price">₹{Number(item.price).toLocaleString('en-IN')}</span>
                                        <button
                                            className="btn-reserve"
                                            onClick={() => setReserveItem(item)}
                                        >
                                            Reserve
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal: List New Item */}
            {showAddModal && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2 className="modal-title">List an Item for Sale</h2>
                        <form onSubmit={handleCreateListing}>
                            <div className="form-group">
                                <label>Title</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="e.g. Engineering Drawing Kit / Mini Drafter"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label>Category</label>
                                <select value={newCategory} onChange={(e) => setNewCategory(e.target.value)}>
                                    {CATEGORIES.map((cat) => (
                                        <option key={cat} value={cat}>
                                            {cat}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-group">
                                <label>Price (₹ INR)</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    required
                                    placeholder="500"
                                    value={newPrice}
                                    onChange={(e) => setNewPrice(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    rows="3"
                                    placeholder="Condition, year of purchase, hostel block / pickup location..."
                                    value={newDesc}
                                    onChange={(e) => setNewDesc(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label>Product Photo</label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => setNewFile(e.target.files[0])}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-primary">
                                    Publish Item
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal: Reserve Item */}
            {reserveItem && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <h2 className="modal-title">Reserve: {reserveItem.title}</h2>
                        <p style={{ marginBottom: '1rem', color: '#57606a' }}>
                            Confirm your contact details so the seller can coordinate campus pickup with you.
                        </p>
                        <form onSubmit={handleReserve}>
                            <div className="form-group">
                                <label>Your Name</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Rahul Sharma"
                                    value={buyerName}
                                    onChange={(e) => setBuyerName(e.target.value)}
                                />
                            </div>
                            <div className="form-group">
                                <label>Contact Info (Mobile / WhatsApp or College Email)</label>
                                <input
                                    type="text"
                                    required
                                    placeholder="+91 98765 43210 or rollno@college.ac.in"
                                    value={buyerContact}
                                    onChange={(e) => setBuyerContact(e.target.value)}
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-secondary" onClick={() => setReserveItem(null)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn-reserve">
                                    Confirm Reservation (₹{Number(reserveItem.price).toLocaleString('en-IN')})
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
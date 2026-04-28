// Global state
let recipes = [];
let currentRecipeId = null;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
  loadRecipes();
  setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
  const recipeForm = document.getElementById('recipeForm');
  recipeForm.addEventListener('submit', handleFormSubmit);

  // Close modals when clicking outside
  window.addEventListener('click', (event) => {
    const recipeModal = document.getElementById('recipeModal');
    const detailModal = document.getElementById('detailModal');
    
    if (event.target === recipeModal) {
      closeRecipeModal();
    }
    if (event.target === detailModal) {
      closeDetailModal();
    }
  });
}

// Load recipes from API
async function loadRecipes() {
  try {
    const response = await fetch('/api/recipes');
    recipes = await response.json();
    displayRecipes();
  } catch (error) {
    console.error('Error loading recipes:', error);
    displayEmptyState();
  }
}

// Display recipes in grid
function displayRecipes() {
  const grid = document.getElementById('recipes-grid');
  
  if (recipes.length === 0) {
    displayEmptyState();
    return;
  }

  grid.innerHTML = recipes.map(recipe => `
    <div class="recipe-card" onclick="openDetailModal(${recipe.id})">
      <div class="recipe-header">
        <div class="recipe-icon">${recipe.image}</div>
        <h3>${escapeHtml(recipe.title)}</h3>
      </div>
      <div class="recipe-body">
        <p class="recipe-author">by ${escapeHtml(recipe.author)}</p>
        <div class="recipe-meta">
          <div class="recipe-meta-item">
            <span class="recipe-meta-label">Servings</span>
            <span class="recipe-meta-value">${recipe.servings}</span>
          </div>
          <div class="recipe-meta-item">
            <span class="recipe-meta-label">Difficulty</span>
            <span class="recipe-meta-value">${recipe.difficulty}</span>
          </div>
        </div>
        <p class="result-text">
          <strong>${Array.isArray(recipe.ingredients) ? recipe.ingredients.length : 0}</strong> ingredients
        </p>
      </div>
    </div>
  `).join('');
}

// Display empty state
function displayEmptyState() {
  const grid = document.getElementById('recipes-grid');
  grid.innerHTML = `
    <div class="empty-state" style="grid-column: 1 / -1;">
      <h3>No recipes yet! 🍽️</h3>
      <p>Be the first to share a delicious recipe</p>
      <button class="btn btn-primary" onclick="openAddRecipeModal(event)">Add First Recipe</button>
    </div>
  `;
}

// Open add recipe modal
function openAddRecipeModal(event) {
  event?.preventDefault();
  currentRecipeId = null;
  document.getElementById('modalTitle').textContent = 'Add New Recipe';
  document.getElementById('recipeForm').reset();
  document.getElementById('recipeModal').classList.add('show');
  document.body.style.overflow = 'hidden';
}

// Close recipe modal
function closeRecipeModal() {
  document.getElementById('recipeModal').classList.remove('show');
  document.body.style.overflow = 'auto';
  currentRecipeId = null;
}

// Handle form submission
async function handleFormSubmit(event) {
  event.preventDefault();

  const recipeData = {
    title: document.getElementById('title').value,
    author: document.getElementById('author').value,
    servings: parseInt(document.getElementById('servings').value),
    difficulty: document.getElementById('difficulty').value,
    image: document.getElementById('image').value,
    ingredients: document.getElementById('ingredients').value
      .split('\n')
      .map(item => item.trim())
      .filter(item => item.length > 0),
    instructions: document.getElementById('instructions').value
  };

  try {
    let response;
    if (currentRecipeId) {
      // Update existing recipe
      response = await fetch(`/api/recipes/${currentRecipeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recipeData)
      });
    } else {
      // Create new recipe
      response = await fetch('/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(recipeData)
      });
    }

    if (response.ok) {
      loadRecipes();
      closeRecipeModal();
      showSuccess(currentRecipeId ? 'Recipe updated!' : 'Recipe shared!');
    } else {
      alert('Error saving recipe');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error saving recipe');
  }
}

// Open recipe detail modal
async function openDetailModal(recipeId) {
  try {
    const response = await fetch(`/api/recipes/${recipeId}`);
    const recipe = await response.json();

    const detailHtml = `
      <div class="recipe-detail-header">
        <div class="recipe-detail-icon">${recipe.image}</div>
        <h2>${escapeHtml(recipe.title)}</h2>
        <p class="recipe-author">by ${escapeHtml(recipe.author)}</p>
      </div>

      <div class="recipe-detail-meta">
        <div class="recipe-detail-item">
          <label>Servings</label>
          <strong>${recipe.servings}</strong>
        </div>
        <div class="recipe-detail-item">
          <label>Difficulty</label>
          <strong>${recipe.difficulty}</strong>
        </div>
        <div class="recipe-detail-item">
          <label>Ingredients</label>
          <strong>${Array.isArray(recipe.ingredients) ? recipe.ingredients.length : 0}</strong>
        </div>
      </div>

      <div class="recipe-detail-section">
        <h3>Ingredients</h3>
        <ul>
          ${(Array.isArray(recipe.ingredients) ? recipe.ingredients : [])
            .map(ing => `<li>${escapeHtml(ing)}</li>`)
            .join('')}
        </ul>
      </div>

      <div class="recipe-detail-section">
        <h3>Instructions</h3>
        <p>${escapeHtml(recipe.instructions).replace(/\n/g, '<br>')}</p>
      </div>

      <div class="recipe-detail-actions">
        <button class="btn btn-primary btn-small" onclick="editRecipe(${recipe.id})">Edit</button>
        <button class="btn btn-danger btn-small" onclick="deleteRecipe(${recipe.id})">Delete</button>
        <button class="btn btn-secondary btn-small" onclick="closeDetailModal()">Close</button>
      </div>
    `;

    document.getElementById('recipeDetail').innerHTML = detailHtml;
    document.getElementById('detailModal').classList.add('show');
    document.body.style.overflow = 'hidden';
  } catch (error) {
    console.error('Error loading recipe:', error);
    alert('Error loading recipe');
  }
}

// Close detail modal
function closeDetailModal() {
  document.getElementById('detailModal').classList.remove('show');
  document.body.style.overflow = 'auto';
}

// Edit recipe
async function editRecipe(recipeId) {
  try {
    const response = await fetch(`/api/recipes/${recipeId}`);
    const recipe = await response.json();

    currentRecipeId = recipe.id;
    document.getElementById('modalTitle').textContent = 'Edit Recipe';
    document.getElementById('title').value = recipe.title;
    document.getElementById('author').value = recipe.author;
    document.getElementById('servings').value = recipe.servings;
    document.getElementById('difficulty').value = recipe.difficulty;
    document.getElementById('image').value = recipe.image;
    document.getElementById('ingredients').value = (Array.isArray(recipe.ingredients) ? recipe.ingredients : []).join('\n');
    document.getElementById('instructions').value = recipe.instructions;

    closeDetailModal();
    document.getElementById('recipeModal').classList.add('show');
    document.body.style.overflow = 'hidden';
  } catch (error) {
    console.error('Error:', error);
    alert('Error loading recipe');
  }
}

// Delete recipe
async function deleteRecipe(recipeId) {
  if (!confirm('Are you sure you want to delete this recipe?')) {
    return;
  }

  try {
    const response = await fetch(`/api/recipes/${recipeId}`, {
      method: 'DELETE'
    });

    if (response.ok) {
      loadRecipes();
      closeDetailModal();
      showSuccess('Recipe deleted!');
    } else {
      alert('Error deleting recipe');
    }
  } catch (error) {
    console.error('Error:', error);
    alert('Error deleting recipe');
  }
}

// Show success message
function showSuccess(message) {
  const recipesSection = document.querySelector('.recipes-section');
  const successDiv = document.createElement('div');
  successDiv.className = 'success';
  successDiv.textContent = message;
  recipesSection.insertBefore(successDiv, recipesSection.firstChild);

  setTimeout(() => {
    successDiv.remove();
  }, 3000);
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

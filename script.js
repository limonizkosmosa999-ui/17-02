const container = document.querySelector('#postsContainer')
const loader =document.querySelector('#loader')
const logContainer = document.querySelector('#consoleLogs')
const errorMsg= document.querySelector('#errorMessage');
const searchInput= document.querySelector('#search');
const postForm=document.querySelector('#postForm');

let allPosts = [];

function customLog(message, isError = false) {
    const time = new Date().toLocaleString('ru-RU', {timeZone: 'Asia/Bishkek'});
    const color = isError ? "#ff6b6b" : "#4af626";
    logContainer.innerHTML += `<span style="color:${color}">[${time}] ${message}</span><br>`;
    logContainer.scrollTop = logContainer.scrollHeight;
}

function showError(text) {
    errorMsg.textContent = text;
    errorMsg.style.display = 'block';
}
function hideError() {
    errorMsg.style.display = 'none';
}


function renderPosts(posts) {
    container.innerHTML = '';
    posts.forEach(post => {
        const item = document.createElement('div');
        item.className = 'post-item';
        item.dataset.postId = post.id;
        item.innerHTML = `
            <div class="post-meta">ID: ${post.id} • USER: ${post.userId}</div>
            <h4>${post.title}</h4>
            <p>${post.body}</p>
            <div class="post-actions">
                <button class="btn-comments" data-action="toggle-comments">Показать комментарии</button>
                <button class="btn-delete" data-action="delete">Удалить</button>
            </div>
            <div class="comments-list" style="display:none;"></div>
        `;
        container.appendChild(item);
    });
}


async function fetchAndRender(limit = 10) {
    container.innerHTML = '';
    loader.style.display = 'block';
    hideError();
    customLog(`Загрузка ${limit} постов...`);

    try {
        const res = await fetch(`https://jsonplaceholder.typicode.com/posts?_limit=${limit}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const posts = await res.json();
        allPosts = [...posts];
        customLog(`Успешно получено ${posts.length} постов`);
        renderPosts(posts);
    } catch (err) {
        customLog(`Ошибка загрузки: ${err.message}`, true);
        showError('⚠️ Не удалось загрузить посты');
    } finally {
        loader.style.display = 'none';
    }
}

function loadPosts() {
    fetchAndRender(10);
}

function loadRandomPosts() {
    const min = 3;
    const max = 30;
    const randomCount = Math.floor(Math.random() * (max - min + 1)) + min;
    fetchAndRender(randomCount);
}

searchInput.addEventListener('input', e => {
    const q = e.target.value.toLowerCase().trim();
    if (!q) {
        renderPosts(allPosts);
        return;
    }
    const filtered = allPosts.filter(p => p.title.toLowerCase().includes(q));
    renderPosts(filtered);
    customLog(`Поиск "${q}" → найдено ${filtered.length} постов`);
});

postForm.addEventListener('submit', async e => {
    e.preventDefault();
    
    const title = document.getElementById('title').value.trim();
    const body = document.getElementById('body').value.trim();
    
    if (!title || !body) {
        alert('Заполните название и текст');
        return;
    }

    customLog('Создание нового поста...');

    try {
        const res = await fetch('https://jsonplaceholder.typicode.com/posts', {
            method: 'POST',
            body: JSON.stringify({ title, body, userId: 99 }),
            headers: { 'Content-type': 'application/json; charset=UTF-8' }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        customLog(`Пост создан, id = ${data.id}`);
        alert(`Пост успешно создан!\nID: ${data.id}`);

        postForm.reset();
    } catch (err) {
        customLog(`Ошибка при создании: ${err.message}`, true);
        alert('Не удалось опубликовать пост');
    }
});

container.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const postEl = btn.closest('.post-item');
    const postId = postEl.dataset.postId;

    if (action === 'delete') {
        if (!confirm('Удалить этот пост?')) return;

        try {
            customLog(`Удаление поста #${postId}...`);
            const res = await fetch(`https://jsonplaceholder.typicode.com/posts/${postId}`, {
                method: 'DELETE'
            });
            if (!res.ok) throw new Error('Не удалось удалить');

            postEl.remove();
            allPosts = allPosts.filter(p => p.id != postId);
            customLog(`Пост #${postId} удалён`);
        } catch (err) {
            customLog(`Ошибка удаления: ${err.message}`, true);
            alert('Не удалось удалить пост');
        }
    }

    else if (action === 'toggle-comments') {
        const commentsBlock = postEl.querySelector('.comments-list');
        const isVisible = commentsBlock.style.display === 'block';

        if (isVisible) {
            commentsBlock.style.display = 'none';
            btn.textContent = 'Показать комментарии';
            return;
        }

        commentsBlock.innerHTML = 'Загрузка комментариев...';
        commentsBlock.style.display = 'block';
        btn.textContent = 'Скрыть комментарии';

        try {
            const res = await fetch(`https://jsonplaceholder.typicode.com/comments?postId=${postId}`);
            if (!res.ok) throw new Error('Ошибка загрузки');

            const comments = await res.json();
            commentsBlock.innerHTML = comments.length 
                ? comments.map(c => `
                    <div class="comment">
                        <strong>${c.name}</strong> <small>(${c.email})</small><br>
                        ${c.body}
                    </div>
                `).join('')
                : '<em>Комментариев пока нет</em>';
        } catch (err) {
            commentsBlock.innerHTML = `<span style="color:#dc3545">Ошибка: ${err.message}</span>`;
        }
    }
});


function clearAll() {
    container.innerHTML = '';
    searchInput.value = '';
    postForm.reset();
    logContainer.innerHTML = '>Система очищена<br>';
    customLog('Готов к работе');
    hideError();
}


customLog('Приложение Admin Dashboard запущено');


// async function getPosts(btn) {
//     container.innerHTML = '';
//     loader.style.display = 'block';        
//     btn.disabled = true;
//     customLog('Начинаю загрузку постов...');

//     try {
//         const response = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');

//         if (!response.ok) {
//             throw new Error(`HTTP ошибка! Статус: ${response.status}`);
//         }

//         const posts = await response.json();    

//         customLog(`Получено ${posts.length} постов. Отрисовываю...`);

//         posts.forEach(post => {
//             const div = document.createElement('div');
//             div.className = 'post-item';
//             div.innerHTML = `
//                 <div class="post-meta">USER ID: ${post.userId} | ID: ${post.id}</div>
//                 <h4>${post.title}</h4>
//                 <p>${post.body}</p>
//             `;
//             container.appendChild(div);
//         });
//     }
//     catch (error) {
//         customLog(`Ошибка: ${error.message}`, true);         
//         container.innerHTML = `                              
//             <div class="error-message">
//                 <strong>Ошибка загрузки:</strong><br>
//                 ${error.message}
//             </div>`;
//     }
//     finally {
//         loader.style.display = 'none';
//         btn.disabled = false;
//     }
// }

// async function createPost(btn) {
//     const originalText = btn.textContent;
//     btn.disabled = true;
//     btn.textContent = "Отправка...";
//     customLog("Отправка POST-запроса...");

//     try {
//         const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
//             method: 'POST',
//             body: JSON.stringify({
//                 title: 'Новый учебный пост',
//                 body: 'Мы успешно отправили POST-запрос',
//                 userId: 99
//             }),
//             headers: {                                  
//                 'Content-type': 'application/json; charset=UTF-8'
//             }
//         });

//         if (!response.ok) throw new Error(`Ошибка ${response.status}`);

//         const result = await response.json();

//         customLog(`Успех! Новый пост получил id: ${result.id}`);
//         alert(`Пост создан (имитация)\nID: ${result.id}`);
//     }
//     catch (error) {
//         customLog(`Ошибка при POST: ${error.message}`, true);
//         alert("Ошибка при отправке поста");
//     }
//     finally {
//         btn.disabled = false;
//         btn.textContent = originalText;
//     }
// }

// function clearAll() {
//     container.innerHTML = '';
//     logContainer.innerHTML = '> Система очищена...<br>';
//     customLog("Готов к новому тесту");
// }